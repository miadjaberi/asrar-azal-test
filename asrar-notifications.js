(function (root) {
  'use strict';

  const POLL_INTERVAL_MS = 15000;
  const DEFAULT_LIMIT = 100;
  let active = null;
  let generation = 0;
  let toastedIds = new Set();

  function recipientQuery(query, session) {
    query = query.eq('recipient_role', session.role);
    if (session.role === 'user') query = query.eq('recipient_id', session.userId);
    return query;
  }

  function isCurrent(token) {
    return !!active && active.token === token && generation === token;
  }

  function reportError(session, message, error) {
    if (!session || session.errorReported) return;
    session.errorReported = true;
    try { session.onError(message); } catch (ignored) {}
    console.warn('Notification service warning', error);
  }

  function safeTitle(row) {
    const title = String(row && row.title || 'اعلان جدید').trim();
    return title.slice(0, 120) || 'اعلان جدید';
  }

  async function stop() {
    const old = active;
    active = null;
    generation++;
    toastedIds = new Set();
    if (!old) return;
    if (old.timer) clearInterval(old.timer);
    if (old.channel && old.client) {
      try { await old.client.removeChannel(old.channel); }
      catch (error) { /* A closed session must not block the next session. */ }
    }
  }

  async function refresh(token) {
    const session = active;
    if (!session || (token && !isCurrent(token))) return 0;
    const currentToken = session.token;
    let query = session.client
      .from('asrar_notifications')
      .select('id', { count: 'exact', head: true })
      .is('read_at', null);
    query = recipientQuery(query, session);
    const result = await query;
    if (result.error) throw result.error;
    if (!isCurrent(currentToken)) return 0;
    session.errorReported = false;
    const count = Number(result.count) || 0;
    try { session.onBadge(count); } catch (error) {}
    return count;
  }

  async function start(options) {
    await stop();
    const opts = options || {};
    const client = opts.client;
    const user = opts.user;
    const role = opts.role;
    if (!client || !user || !user.id || !['admin', 'user'].includes(role)) {
      throw new Error('اطلاعات نشست اعلان معتبر نیست.');
    }

    const token = ++generation;
    active = {
      token,
      client,
      userId: user.id,
      role,
      onBadge: typeof opts.onBadge === 'function' ? opts.onBadge : function () {},
      onNew: typeof opts.onNew === 'function' ? opts.onNew : function () {},
      onError: typeof opts.onError === 'function' ? opts.onError : function () {},
      errorReported: false,
      channel: null,
      timer: null
    };

    await refresh(token);
    if (!isCurrent(token)) return;
    const session = active;

    const filter = role === 'admin'
      ? 'recipient_role=eq.admin'
      : 'recipient_id=eq.' + user.id;

    active.channel = client
      .channel('asrar-notifications-' + role + '-' + user.id)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'asrar_notifications',
        filter
      }, payload => {
        if (!isCurrent(token)) return;
        const row = payload && payload.new;
        if (!row || !row.id || toastedIds.has(row.id)) return;
        if (row.recipient_role !== role) return;
        if (role === 'user' && row.recipient_id !== user.id) return;
        toastedIds.add(row.id);
        if (toastedIds.size > 250) toastedIds = new Set(Array.from(toastedIds).slice(-150));
        try { active.onNew({ id: row.id, title: safeTitle(row), notification_type: row.notification_type || 'message' }); }
        catch (error) {}
        refresh(token).catch(error => reportError(session, 'به‌روزرسانی وضعیت اعلان‌ها ناموفق بود. اتصال اینترنت را بررسی کنید.', error));
      })
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reportError(session, 'اتصال زنده اعلان‌ها برقرار نشد؛ اعلان‌ها با بازبینی دوره‌ای به‌روزرسانی می‌شوند.', status);
      });

    const interval = Number(opts.pollIntervalMs) || POLL_INTERVAL_MS;
    active.timer = setInterval(() => {
      refresh(token).catch(error => reportError(session, 'به‌روزرسانی اعلان‌ها موقتاً ناموفق بود. اتصال اینترنت را بررسی کنید.', error));
    }, interval);
  }

  async function list(limit) {
    const session = active;
    if (!session) throw new Error('نشست اعلان فعال نیست.');
    const safeLimit = Math.max(1, Math.min(150, Number(limit) || DEFAULT_LIMIT));
    let query = session.client
      .from('asrar_notifications')
      .select('id,recipient_role,recipient_id,thread_id,message_id,notification_type,related_id,title,created_at,read_at')
      .order('created_at', { ascending: false })
      .limit(safeLimit);
    query = recipientQuery(query, session);
    const result = await query;
    if (result.error) throw result.error;
    if (active !== session) return [];
    return result.data || [];
  }

  async function markOne(id) {
    const session = active;
    if (!session || !id) throw new Error('اعلان انتخاب‌شده معتبر نیست.');
    let query = session.client
      .from('asrar_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id)
      .eq('recipient_role', session.role)
      .is('read_at', null);
    if (session.role === 'user') query = query.eq('recipient_id', session.userId);
    const result = await query.select('id').maybeSingle();
    if (result.error) throw result.error;

    if (!result.data) {
      let verify = session.client
        .from('asrar_notifications')
        .select('id,read_at')
        .eq('id', id)
        .eq('recipient_role', session.role);
      if (session.role === 'user') verify = verify.eq('recipient_id', session.userId);
      const checked = await verify.maybeSingle();
      if (checked.error) throw checked.error;
      if (!checked.data || !checked.data.read_at) {
        throw new Error('خوانده‌شدن همین اعلان تأیید نشد.');
      }
    }

    await refresh(session.token);
    return { changed: !!result.data };
  }

  async function markAllAdmin() {
    const session = active;
    if (!session || session.role !== 'admin') {
      throw new Error('این عملیات فقط برای حساب مدیر مجاز است.');
    }
    const result = await session.client
      .from('asrar_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('recipient_role', 'admin')
      .is('read_at', null)
      .select('id');
    if (result.error) throw result.error;
    await refresh(session.token);
    return (result.data || []).length;
  }

  const api = { start, stop, refresh: () => refresh(), list, markOne, markAllAdmin };
  root.ASRARNotifications = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
