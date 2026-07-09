import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ChatPage() {
  const { interestId } = useParams();
  const { user } = useAuth();
  const { socket, joinConversation, sendMessage: socketSendMessage } = useSocket();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [interest, setInterest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [otherUser, setOtherUser] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    loadChatData();
  }, [interestId]);

  useEffect(() => {
    if (socket && interest) {
      joinConversation(parseInt(interestId));

      const handleMessage = (msg) => {
        setMessages((prev) => [...prev, msg]);
      };

      const handleTyping = (data) => {
        if (data.userId !== user.id) {
          setIsTyping(true);
          clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 2000);
        }
      };

      const handleStopTyping = () => setIsTyping(false);

      socket.on('receive_message', handleMessage);
      socket.on('user_typing', handleTyping);
      socket.on('user_stop_typing', handleStopTyping);

      return () => {
        socket.off('receive_message', handleMessage);
        socket.off('user_typing', handleTyping);
        socket.off('user_stop_typing', handleStopTyping);
      };
    }
  }, [socket, interest]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatData = async () => {
    try {
      const { data } = await api.get(`/conversations/${interestId}/messages`);
      setMessages(data.messages);

      // Get interest details to determine other user
      const interestsRes = await api.get('/interests');
      const found = interestsRes.data.interests.find((i) => i.id === parseInt(interestId));

      if (found) {
        setInterest(found);
        // Determine the other party
        if (user.role === 'tenant') {
          setOtherUser(found.listing?.owner || { name: 'Owner' });
        } else {
          setOtherUser(found.tenant || { name: 'Tenant' });
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load chat');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    socketSendMessage(parseInt(interestId), newMessage.trim(), otherUser?.id);
    setNewMessage('');
  };

  const handleTypingInput = (e) => {
    setNewMessage(e.target.value);
    if (socket) {
      socket.emit('typing', { interestId: parseInt(interestId) });
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  return (
    <div className="page" style={{ padding: '16px 0', height: 'calc(100vh - 72px)', display: 'flex', flexDirection: 'column' }}>
      {/* Chat Header */}
      <div className="glass-card" style={{
        padding: '16px 24px',
        marginBottom: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm">← Back</button>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-heading)' }}>
              💬 Chat with {otherUser?.name || 'User'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              {interest?.listing?.title || 'Listing'}
            </p>
          </div>
        </div>
        {isTyping && (
          <span style={{
            fontSize: '0.8rem',
            color: 'var(--accent-cyan)',
            animation: 'pulse 1.5s infinite',
          }}>
            typing...
          </span>
        )}
      </div>

      {/* Messages Area */}
      <div className="glass-card" style={{
        flex: 1,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        padding: 0,
      }}>
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}>
          {messages.length === 0 ? (
            <div style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              color: 'var(--text-muted)',
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '12px' }}>💬</div>
              <p>No messages yet. Say hello!</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === user.id;
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    justifyContent: isMine ? 'flex-end' : 'flex-start',
                    animation: 'fadeIn 0.3s ease',
                  }}
                >
                  <div style={{
                    maxWidth: '70%',
                    padding: '12px 16px',
                    borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    background: isMine
                      ? 'linear-gradient(135deg, rgba(6,182,212,0.3), rgba(139,92,246,0.3))'
                      : 'rgba(30, 41, 59, 0.8)',
                    border: `1px solid ${isMine ? 'rgba(6,182,212,0.3)' : 'var(--border-color)'}`,
                  }}>
                    {!isMine && (
                      <p style={{
                        fontSize: '0.75rem',
                        color: 'var(--accent-cyan)',
                        fontWeight: 600,
                        marginBottom: '4px',
                      }}>
                        {msg.sender?.name || 'User'}
                      </p>
                    )}
                    <p style={{ fontSize: '0.92rem', lineHeight: 1.5, wordBreak: 'break-word' }}>
                      {msg.content}
                    </p>
                    <p style={{
                      fontSize: '0.7rem',
                      color: 'var(--text-muted)',
                      marginTop: '6px',
                      textAlign: isMine ? 'right' : 'left',
                    }}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <form
          onSubmit={handleSend}
          style={{
            padding: '16px 20px',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            gap: '12px',
            background: 'rgba(15, 23, 42, 0.5)',
          }}
        >
          <input
            type="text"
            className="form-input"
            value={newMessage}
            onChange={handleTypingInput}
            placeholder="Type a message..."
            style={{ flex: 1, marginBottom: 0 }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!newMessage.trim()}
          >
            Send 📤
          </button>
        </form>
      </div>
    </div>
  );
}
