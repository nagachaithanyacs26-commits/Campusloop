
import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getConversations, startConversation as startDirectConversation, getConversationMessages, sendDirectMessage } from '../services/api';
import toast from 'react-hot-toast';
import {
  Search,
  Send,
  Paperclip,
  MoreVertical,
  Phone,
  Video,
  MessageCircle,
  ArrowLeft,
  Smile,
  CheckCheck,
  Users,
} from 'lucide-react';

function formatMessageTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
}

function Messages() {
  const { getToken } = useAuth();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [messageText, setMessageText] = useState('');
  const [showConversations, setShowConversations] = useState(true);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [startingConversation, setStartingConversation] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadConversations() {
      try {
        const token = await getToken();
        const result = await getConversations(token);
        if (!active) return;
        const rows = (result.conversations || []).map((item) => ({ ...item, online: false, color: 'bg-indigo-100 text-indigo-700', messages: [] }));
        setConversations(rows);

        const resourceId = searchParams.get('resource');
        const recipientId = searchParams.get('to');
        if (resourceId || recipientId) {
          const opened = await startDirectConversation(resourceId ? { resourceId } : { userId: recipientId });
          if (!active) return;
          const conversation = { ...opened.conversation, online: false, color: 'bg-indigo-100 text-indigo-700', unread: 0, messages: opened.messages || [] };
          setConversations((items) => [conversation, ...items.filter((item) => item.id !== conversation.id)]);
          setSelectedId(conversation.id);
          setShowConversations(false);
        }
      } catch (error) { if (active) toast.error(error.response?.data?.message || 'Unable to load conversations.'); }
    }
    loadConversations();
    return () => { active = false; };
  }, [getToken, searchParams]);

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId
  );

  const filteredConversations = conversations.filter((conversation) =>
    conversation.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConversation?.messages]);

  useEffect(() => {
    let active = true;
    async function refreshSelectedConversation() {
      try {
        const token = await getToken();
        const result = await getConversations(token);
        if (!active) return;
        setConversations((items) => {
          const existingById = new Map(items.map((item) => [item.id, item]));
          const serverRows = (result.conversations || []).map((summary) => ({
            ...existingById.get(summary.id),
            ...summary,
            online: false,
            color: 'bg-indigo-100 text-indigo-700',
            messages: existingById.get(summary.id)?.messages || [],
          }));
          const serverIds = new Set(serverRows.map((item) => item.id));
          const localOnlyRows = items.filter((item) => !serverIds.has(item.id));
          return [...localOnlyRows, ...serverRows];
        });

        if (selectedId) {
          const thread = await getConversationMessages(selectedId, token);
          if (!active) return;
          const latestMessage = thread.messages?.[thread.messages.length - 1];
          setConversations((items) => items.map((item) => item.id === selectedId ? {
            ...item,
            messages: thread.messages || [],
            ...(latestMessage ? { lastMessage: latestMessage.text, time: latestMessage.time } : {}),
          } : item));
        }
      } catch {
        // Keep the current chat visible if a polling request briefly fails.
      }
    }
    const timer = window.setInterval(refreshSelectedConversation, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [getToken, selectedId]);

  async function openConversation(id) {
    setSelectedId(id);
    setShowConversations(false);
    try { const token = await getToken(); const result = await getConversationMessages(id, token); setConversations((items) => items.map((item) => item.id === id ? { ...item, messages: result.messages || [], unread: 0 } : item)); }
    catch (error) { toast.error(error.response?.data?.message || 'Unable to load messages.'); }
  }

  async function sendMessage(event) {
    event.preventDefault();

    const trimmedMessage = messageText.trim();

    if (!trimmedMessage || !selectedConversation) {
      return;
    }

    try { const token = await getToken(); const result = await sendDirectMessage(selectedId, trimmedMessage, token); setConversations((items) => items.map((item) => item.id === selectedId ? { ...item, messages: [...item.messages, result.message], lastMessage: trimmedMessage, time: result.message.time } : item)); setMessageText(''); inputRef.current?.focus(); }
    catch (error) { toast.error(error.response?.data?.message || 'Unable to send message.'); }
  }

  function startConversation() {
    setShowNewConversation(true);
  }

  async function submitNewConversation(event) {
    event.preventDefault();
    const email = recipientEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Enter a valid student email address.');
      return;
    }
    try {
      setStartingConversation(true);
      const result = await startDirectConversation({ email });
      const conversation = { ...result.conversation, online: false, color: 'bg-indigo-100 text-indigo-700', unread: 0, messages: result.messages || [] };
      setConversations((items) => [conversation, ...items.filter((item) => item.id !== conversation.id)]);
      setSelectedId(conversation.id);
      setShowConversations(false);
      setShowNewConversation(false);
      setRecipientEmail('');
      setSearchTerm('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to start this conversation.');
    } finally {
      setStartingConversation(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-110px)] min-h-[540px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Page heading */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Messages
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Connect with your campus community.
          </p>
        </div>

        <button
          type="button"
          onClick={startConversation}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:px-4"
        >
          <MessageCircle size={17} />
          <span className="hidden sm:inline">New conversation</span>
          <span className="sm:hidden">New</span>
        </button>
      </div>

      {/* Chat layout */}
      <div className="flex min-h-0 flex-1">
        {/* Conversation list */}
        <aside
          className={`w-full shrink-0 border-r border-slate-100 md:w-[300px] lg:w-[340px] ${
            showConversations ? 'flex' : 'hidden md:flex'
          } flex-col`}
        >
          {/* Search */}
          <div className="border-b border-slate-100 p-4">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search conversations..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {/* Conversation heading */}
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              All conversations
            </h2>

            <span className="rounded-full bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-600">
              {conversations.length}
            </span>
          </div>

          {/* Conversation items */}
          <div className="flex-1 overflow-y-auto px-2 pb-3">
            {filteredConversations.map((conversation) => {
              const lastMessage =
                conversation.messages[conversation.messages.length - 1];

              const isSelected = conversation.id === selectedId;

              return (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => openConversation(conversation.id)}
                  className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition ${
                    isSelected
                      ? 'bg-indigo-50 ring-1 ring-indigo-100'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="relative shrink-0">
                    {conversation.avatar ? <img src={conversation.avatar} alt="" className="h-11 w-11 rounded-full object-cover" /> : <div className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold ${conversation.color}`}>{conversation.initials}</div>}

                    {conversation.online && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {conversation.name}
                      </p>

                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatMessageTime(lastMessage?.time || conversation.time)}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {lastMessage?.sender === 'me' ? 'You: ' : ''}
                      {lastMessage?.text || conversation.lastMessage || 'Start a conversation'}
                    </p>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-[10px] text-slate-400">
                        {conversation.course}
                      </span>

                      {conversation.unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
                          {conversation.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredConversations.length === 0 && (
              <div className="px-4 py-10 text-center">
                <Search
                  size={28}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-3 text-sm font-medium text-slate-600">
                  No conversations found
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Try searching for another name.
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* Active chat */}
        <section
          className={`min-w-0 flex-1 flex-col ${
            showConversations ? 'hidden md:flex' : 'flex'
          }`}
        >
          {selectedConversation ? (
            <>
              {/* Chat header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowConversations(true)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={20} />
                  </button>

                  <div className="relative shrink-0">
                    {selectedConversation.avatar ? <img src={selectedConversation.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : <div className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${selectedConversation.color}`}>{selectedConversation.initials}</div>}

                    {selectedConversation.online && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-slate-900">
                      {selectedConversation.name}
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {selectedConversation.online
                        ? 'Online now'
                        : selectedConversation.course}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Voice call"
                    title="Voice call (demo)"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                    onClick={() =>
                      window.alert('Voice calling will be available in a future version.')
                    }
                  >
                    <Phone size={18} />
                  </button>

                  <button
                    type="button"
                    aria-label="Video call"
                    title="Video call (demo)"
                    className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600 sm:block"
                    onClick={() =>
                      window.alert('Video calling will be available in a future version.')
                    }
                  >
                    <Video size={19} />
                  </button>

                  <button
                    type="button"
                    aria-label="More options"
                    title="More options"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
                    onClick={() =>
                      window.alert('More chat options will be available in a future version.')
                    }
                  >
                    <MoreVertical size={19} />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/60 px-4 py-5 sm:px-6">
                <div className="flex justify-center">
                  <span className="rounded-full bg-white px-3 py-1 text-[10px] font-medium text-slate-400 shadow-sm">
                    Your campus conversation
                  </span>
                </div>

                {selectedConversation.messages.map((message, index) => {
                  const isMine = message.sender === 'me';

                  const previousMessage =
                    selectedConversation.messages[index - 1];

                  const showSender =
                    !isMine &&
                    (!previousMessage ||
                      previousMessage.sender !== message.sender);

                  return (
                    <div
                      key={message.id}
                      className={`flex items-end gap-2 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isMine && (
                        <div className="h-7 w-7 shrink-0">
                          {showSender && (
                            <div
                              className={`flex h-7 w-7 items-center justify-center rounded-full text-[9px] font-bold ${selectedConversation.color}`}
                            >
                              {selectedConversation.initials}
                            </div>
                          )}
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] sm:max-w-[75%] ${
                          isMine ? 'items-end' : 'items-start'
                        } flex flex-col`}
                      >
                        <div
                          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            isMine
                              ? 'rounded-br-md bg-indigo-600 text-white'
                              : 'rounded-bl-md border border-slate-100 bg-white text-slate-700 shadow-sm'
                          }`}
                        >
                          {message.text}
                        </div>

                        <div
                          className={`mt-1 flex items-center gap-1 px-1 text-[10px] text-slate-400 ${
                            isMine ? 'justify-end' : ''
                          }`}
                        >
                          <span>{formatMessageTime(message.time)}</span>

                          {isMine && (
                            <CheckCheck
                              size={13}
                              className="text-indigo-500"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {selectedConversation.messages.length === 0 && (
                  <div className="flex h-full min-h-40 flex-col items-center justify-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                      <MessageCircle size={26} />
                    </div>

                    <h3 className="mt-4 text-sm font-semibold text-slate-800">
                      Start the conversation
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Send your first message below.
                    </p>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Message input */}
              <form
                onSubmit={sendMessage}
                className="border-t border-slate-100 bg-white p-3 sm:p-4"
              >
                <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-50">
                  <button
                    type="button"
                    aria-label="Attachments"
                    title="Attachments (coming soon)"
                    className="hidden rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-indigo-600 sm:block"
                    onClick={() =>
                      window.alert('File attachments will be available in a future version.')
                    }
                  >
                    <Paperclip size={19} />
                  </button>

                  <input
                    ref={inputRef}
                    type="text"
                    value={messageText}
                    onChange={(event) => setMessageText(event.target.value)}
                    placeholder="Type your message..."
                    aria-label="Type your message"
                    className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-700 outline-none placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    aria-label="Emoji"
                    title="Emoji picker (coming soon)"
                    className="hidden rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-indigo-600 sm:block"
                    onClick={() =>
                      setMessageText((previous) => previous + ' ðŸ˜Š')
                    }
                  >
                    <Smile size={19} />
                  </button>

                  <button
                    type="submit"
                    disabled={!messageText.trim()}
                    aria-label="Send message"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Send size={18} />
                  </button>
                </div>

                <p className="mt-2 text-center text-[10px] text-slate-400">
                  CampusLoop messaging Â· Frontend demo
                </p>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                <Users size={30} />
              </div>

              <h2 className="mt-4 text-lg font-bold text-slate-800">
                Your campus connections
              </h2>

              <p className="mt-2 max-w-sm text-sm text-slate-500">
                Select a conversation or start a new one to connect with your campus community.
              </p>
            </div>
          )}
        </section>
      </div>

      {showNewConversation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowNewConversation(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="new-conversation-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 id="new-conversation-title" className="text-lg font-bold text-slate-900">New conversation</h2>
            <p className="mt-1 text-sm text-slate-500">Enter the registered email address of the student you want to message.</p>
            <form onSubmit={submitNewConversation} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold text-slate-700">
                Student email
                <input autoFocus required type="email" autoComplete="email" value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} placeholder="student@example.com" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setShowNewConversation(false); setRecipientEmail(''); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={startingConversation} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{startingConversation ? 'Opening…' : 'Open conversation'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default Messages;
