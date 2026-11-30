// FrontEnd/src/pages/Chat.jsx   (opened at /chat, needs a login)
//
//   /chat                 the inbox, nothing open
//   /chat?c=<id>          one chat open
//   /chat?ad=<adId>       "Chat with seller" from an ad: opens (or creates) the chat, then becomes ?c=<id>
//   ...&offer=1           open it on the MAKE OFFER tab
//
// New messages arrive through Socket.IO (utils/socket.js): the server says "something changed in
// chat X" and this page asks the API for the details. If the socket is down it checks every 15 seconds.

import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import CategoryBar from '../components/CategoryBar';
import ChatInbox from '../components/ChatInbox';
import ChatThread from '../components/ChatThread';
import ChatComposer from '../components/ChatComposer';
import { API_URL } from '../config';
import { closeSocket, useSocketConnected, useSocketEvents } from '../utils/socket';

const FALLBACK_CHECK_MS = 15000;
const EMPTY_THREAD = { conversation: null, messages: [] };

const readError = (err, fallback) => {
  const data = err.response?.data;
  return (typeof data === 'string' ? data : data?.message) || fallback;
};

const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

const Chat = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const selectedId = params.get('c') || '';
  const adParam = params.get('ad') || '';
  const wantOffer = params.get('offer') === '1';

  const [categories, setCategories] = useState([]);
  const [inbox, setInbox] = useState(null); // null while loading
  const [inboxError, setInboxError] = useState('');
  const [thread, setThread] = useState(EMPTY_THREAD);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState('');
  const [sendError, setSendError] = useState('');
  const [startError, setStartError] = useState('');
  const connected = useSocketConnected();

  // always-current copies, so timers and socket callbacks never use old values
  const selectedRef = useRef(selectedId);
  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);
  const threadRef = useRef(EMPTY_THREAD);
  const commitThread = (next) => {
    threadRef.current = next;
    setThread(next);
  };

  // an expired login: forget it and go to the login page, which brings you back here
  const handleAuth = useCallback(
    (err) => {
      if (err.response?.status !== 401) return false;
      localStorage.removeItem('token');
      closeSocket();
      navigate('/login', { replace: true, state: { from: { pathname: '/chat' }, message: 'Please log in to see your chats.' } });
      return true;
    },
    [navigate]
  );

  // ---------- loading ----------
  const loadInbox = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/chat/conversations`, authConfig());
      setInbox(res.data);
      setInboxError('');
    } catch (err) {
      if (!handleAuth(err)) setInboxError('Could not load your chats. Check that the backend is running.');
    }
  }, [handleAuth]);

  // reset = true: the whole chat from the start. Otherwise only messages newer than the last one we have.
  const loadThread = useCallback(
    async (id, reset) => {
      const have = reset ? [] : threadRef.current.messages;
      const after = have.length ? have[have.length - 1]._id : null;
      try {
        const res = await axios.get(`${API_URL}/chat/conversations/${id}/messages`, {
          ...authConfig(),
          params: after ? { after } : {},
        });
        if (selectedRef.current !== id) return; // moved to another chat while waiting

        const base = reset ? [] : threadRef.current.messages;
        const seen = new Set(base.map((m) => m._id));
        const fresh = res.data.messages.filter((m) => !seen.has(m._id));
        commitThread({ conversation: res.data.conversation, messages: [...base, ...fresh] });
        setThreadError('');
        if (reset || fresh.length > 0) window.dispatchEvent(new Event('olx-unread-changed')); // the header badge
      } catch (err) {
        if (handleAuth(err) || selectedRef.current !== id) return;
        if (reset) setThreadError(err.response?.status === 404 ? 'This chat is not available.' : 'Could not load the messages.');
      }
    },
    [handleAuth]
  );

  useEffect(() => {
    axios
      .get(`${API_URL}/categories`)
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  // "Chat with seller" from an ad: open or create the chat, then move to /chat?c=<id>
  useEffect(() => {
    if (!adParam) return undefined;
    let ignore = false;
    setStartError('');
    axios
      .post(`${API_URL}/chat/conversations`, { adId: adParam }, authConfig())
      .then((res) => {
        if (!ignore) navigate(`/chat?c=${res.data.conversationId}${wantOffer ? '&offer=1' : ''}`, { replace: true });
      })
      .catch((err) => {
        if (ignore || handleAuth(err)) return;
        setStartError(readError(err, 'Could not start the chat.'));
      });
    return () => {
      ignore = true;
    };
  }, [adParam, wantOffer, navigate, handleAuth]);

  // a chat was opened (or closed)
  useEffect(() => {
    setSendError('');
    commitThread(EMPTY_THREAD);
    setThreadError('');
    if (!selectedId) {
      setThreadLoading(false);
      return undefined;
    }
    let ignore = false;
    setThreadLoading(true);
    loadThread(selectedId, true).finally(() => {
      if (ignore) return;
      setThreadLoading(false);
      loadInbox(); // opening a chat marks it read, so the unread number in the list changes
    });
    return () => {
      ignore = true;
    };
  }, [selectedId, loadThread, loadInbox]);

  // ---------- staying up to date ----------
  const refreshFor = (conversationId) => {
    loadInbox();
    if (conversationId && conversationId === selectedRef.current) loadThread(conversationId, false);
  };
  useSocketEvents({
    'message:new': (data) => refreshFor(data?.conversationId),
    'conversation:read': (data) => refreshFor(data?.conversationId),
  });

  const refreshAll = useCallback(() => {
    loadInbox();
    if (selectedRef.current) loadThread(selectedRef.current, false);
  }, [loadInbox, loadThread]);

  // while the socket is down, look for news ourselves
  const connectedRef = useRef(connected);
  useEffect(() => {
    connectedRef.current = connected;
  }, [connected]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden && !connectedRef.current) refreshAll();
    }, FALLBACK_CHECK_MS);
    return () => clearInterval(timer);
  }, [refreshAll]);

  // (re)connected: catch up on anything that arrived while we were away
  useEffect(() => {
    if (connected) refreshAll();
  }, [connected, refreshAll]);

  // back on this browser tab
  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) refreshAll();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refreshAll]);

  // ---------- actions ----------
  const post = async (body) => {
    setSendError('');
    const id = selectedId;
    try {
      const res = await axios.post(`${API_URL}/chat/conversations/${id}/messages`, body, authConfig());
      const current = threadRef.current;
      if (selectedRef.current === id && !current.messages.some((m) => m._id === res.data._id)) {
        commitThread({
          conversation: { ...current.conversation, unreadByOther: (current.conversation?.unreadByOther || 0) + 1 },
          messages: [...current.messages, res.data],
        });
      }
      loadInbox();
      return true;
    } catch (err) {
      if (!handleAuth(err)) setSendError(readError(err, 'Could not send your message. Please try again.'));
      return false;
    }
  };

  const toggleImportant = async (conv) => {
    const next = !conv.important;
    const setStar = (value) => setInbox((list) => (list || []).map((c) => (c._id === conv._id ? { ...c, important: value } : c)));
    setStar(next); // show it at once
    try {
      await axios.patch(`${API_URL}/chat/conversations/${conv._id}/important`, { important: next }, authConfig());
    } catch (err) {
      setStar(!next); // it did not work: put it back
      handleAuth(err);
    }
  };

  const open = (id) => navigate(`/chat?c=${id}`);
  const close = () => navigate('/chat');

  const showRight = Boolean(selectedId || adParam); // on small screens only one side is shown

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar />
      <CategoryBar tree={categories} />

      <main className="mx-auto w-full max-w-[1920px] px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex h-[calc(100vh-11.5rem)] min-h-[520px] overflow-hidden rounded-lg border border-line bg-white">
          {/* left: inbox */}
          <div
            className={`${showRight ? 'hidden lg:flex' : 'flex'} min-h-0 w-full flex-col border-r border-line lg:w-[400px] lg:shrink-0 xl:w-[440px]`}
          >
            <ChatInbox
              conversations={inbox}
              error={inboxError}
              selectedId={selectedId}
              onSelect={open}
              onToggleImportant={toggleImportant}
            />
          </div>

          {/* right: the open chat */}
          <div className={`${showRight ? 'flex' : 'hidden lg:flex'} min-h-0 min-w-0 flex-1 flex-col`}>
            {startError ? (
              <div className="m-auto max-w-[420px] p-6 text-center">
                <p role="alert" className="text-lg font-bold">
                  {startError}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <Link to={`/ads/${adParam}`} className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 font-bold text-white hover:bg-brand-dark">
                    Back to the ad
                  </Link>
                  <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-full border border-line px-5 font-bold hover:bg-tint">
                    Go to inbox
                  </button>
                </div>
              </div>
            ) : adParam && !selectedId ? (
              <p className="m-auto text-muted">Opening chat...</p>
            ) : !selectedId ? (
              <div className="m-auto max-w-[320px] p-6 text-center">
                <span className="mx-auto mb-3 grid size-16 place-items-center rounded-full bg-tint text-brand">
                  <MessageCircle size={30} aria-hidden="true" />
                </span>
                <p className="text-lg font-bold">Select a chat</p>
                <p className="mt-1 text-muted">Pick a conversation on the left to read it and reply.</p>
              </div>
            ) : (
              <>
                <ChatThread
                  key={selectedId}
                  conversation={thread.conversation}
                  messages={thread.messages}
                  loading={threadLoading}
                  error={threadError}
                  onClose={close}
                  onUnauthorized={() => handleAuth({ response: { status: 401 } })}
                />
                {thread.conversation && (
                  <ChatComposer
                    key={selectedId}
                    role={thread.conversation.role}
                    ad={thread.conversation.ad}
                    error={sendError}
                    initialTab={wantOffer ? 'offer' : 'chat'}
                    onSendText={(text) => post({ text })}
                    onSendOffer={(amount) => post({ type: 'offer', amount })}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Chat;