import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Phone, Video, Users, Settings, Send, Plus, MoreVertical, Smile, User, UserPlus, Users as UsersIcon, Check, X, Image as ImageIcon, File as FileIcon, Sun, Moon, Paintbrush } from 'lucide-react';
import { useMediaRecorder } from 'react-media-recorder';
import io from 'socket.io-client';
import Peer from 'simple-peer';

const defaultAvatars = ['😀','😎','👩‍💻','🧑‍🚀','👩‍🎨','🦸‍♂️','🧙‍♂️','👩‍🔬','🧑‍🍳','🧑‍🎤'];
const defaultBackgrounds = [
  'bg-gradient-to-br from-gray-900 to-gray-800',
  'bg-gradient-to-br from-blue-900 to-purple-900',
  'bg-gradient-to-br from-red-900 to-yellow-900',
  'bg-gradient-to-br from-green-900 to-teal-900',
];

const initialUsers = [
  { id: 2, name: 'Emma', email: 'emma@email.com', avatar: '👩‍💻', online: true },
  { id: 3, name: 'Mike', email: 'mike@email.com', avatar: '🧑‍🚀', online: false },
  { id: 4, name: 'Jessica', email: 'jessica@email.com', avatar: '👩‍🎨', online: true },
  { id: 5, name: 'Dad', email: 'dad@email.com', avatar: '🦸‍♂️', online: false },
];

function getRandomAvatar() {
  return defaultAvatars[Math.floor(Math.random() * defaultAvatars.length)];
}

const SocialApp = ({ user, onShowAccount }) => {
  const [activeTab, setActiveTab] = useState('chats');
  const [selectedChat, setSelectedChat] = useState(null);
  const [message, setMessage] = useState('');
  const [chats, setChats] = useState([]);
  const [friends, setFriends] = useState([]); // {id, name, avatar, online}
  const [friendRequests, setFriendRequests] = useState([]); // {id, name, avatar, email}
  const [allUsers] = useState(initialUsers);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [chatBg, setChatBg] = useState(defaultBackgrounds[0]);
  const messagesEndRef = useRef(null);

  // Notification sound
  const notificationSound = new Audio('https://cdn.pixabay.com/audio/2022/07/26/audio_124bfae3b2.mp3');

  // Track unread messages for badge
  const [unread, setUnread] = useState({}); // {chatId: count}

  // Play sound and set badge for new messages in inactive chats
  useEffect(() => {
    const handleNewMessage = (chatId) => {
      if (!selectedChat || selectedChat.id !== chatId) {
        setUnread(prev => ({ ...prev, [chatId]: (prev[chatId] || 0) + 1 }));
        notificationSound.play();
      }
    };
    // Listen for new messages (simulate by watching chats state)
    let lastCounts = {};
    chats.forEach(chat => {
      lastCounts[chat.id] = chat.messages.length;
    });
    const interval = setInterval(() => {
      chats.forEach(chat => {
        if (chat.messages.length > (lastCounts[chat.id] || 0)) {
          handleNewMessage(chat.id);
          lastCounts[chat.id] = chat.messages.length;
        }
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [chats, selectedChat]);

  // Reset unread badge when opening chat
  useEffect(() => {
    if (selectedChat) {
      setUnread(prev => ({ ...prev, [selectedChat.id]: 0 }));
    }
  }, [selectedChat]);

  // Expanded emoji reactions
  const emojiList = ['❤️', '😂', '👍', '😍', '😮', '😢', '👏', '🎉', '😡', '🙏'];

  // Simulate online status
  useEffect(() => {
    const interval = setInterval(() => {
      setFriends(friends => friends.map(f => ({ ...f, online: Math.random() > 0.5 })));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Theme toggle
  useEffect(() => {
    document.body.className = theme === 'dark' ? 'bg-gray-900' : 'bg-white';
  }, [theme]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(() => { scrollToBottom(); }, [selectedChat?.messages]);

  // Friend request actions
  const sendFriendRequest = (userObj) => {
    if (friends.find(f => f.id === userObj.id) || friendRequests.find(r => r.id === userObj.id)) return;
    setFriendRequests(reqs => [...reqs, userObj]);
  };
  const acceptFriend = (id) => {
    const req = friendRequests.find(r => r.id === id);
    if (req) {
      setFriends(f => [...f, req]);
      setFriendRequests(r => r.filter(fr => fr.id !== id));
    }
  };
  const rejectFriend = (id) => {
    setFriendRequests(r => r.filter(fr => fr.id !== id));
  };

  // New chat/group
  const createChat = (friend) => {
    if (chats.find(c => !c.isGroup && c.members.includes(friend.id))) return;
    const chat = {
      id: Date.now(),
      name: friend.name,
      avatar: friend.avatar,
      isGroup: false,
      members: [user.id, friend.id],
      messages: [],
    };
    setChats(cs => [...cs, chat]);
    setShowNewChat(false);
  };
  const createGroup = (groupName, memberIds) => {
    const groupMembers = [user.id, ...memberIds];
    const group = {
      id: Date.now(),
      name: groupName,
      avatar: getRandomAvatar(),
      isGroup: true,
      members: groupMembers,
      messages: [],
    };
    setChats(cs => [...cs, group]);
    setShowNewGroup(false);
  };

  const sendMessage = () => {
    if (!message.trim() || !selectedChat) return;
    const newMessage = {
      id: Date.now(),
      text: message,
      sender: 'me',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChats(prev => prev.map(chat =>
      chat.id === selectedChat.id
        ? { ...chat, messages: [...chat.messages, newMessage], lastMessage: message }
        : chat
    ));
    setMessage('');
  };

  // File/Image Sharing
  const handleFileSend = (e) => {
    const file = e.target.files[0];
    if (!file || !selectedChat) return;
    const isImage = file.type.startsWith('image/');
    const reader = new FileReader();
    reader.onload = ev => {
      const newMessage = {
        id: Date.now(),
        text: '',
        sender: 'me',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        file: {
          name: file.name,
          url: ev.target.result,
          isImage,
        },
        reactions: [],
      };
      setChats(prev => prev.map(chat =>
        chat.id === selectedChat.id
          ? { ...chat, messages: [...chat.messages, newMessage], lastMessage: file.name }
          : chat
      ));
    };
    reader.readAsDataURL(file);
  };

  // Add reaction to message
  const addReaction = (chatId, msgId, emoji) => {
    setChats(prev => prev.map(chat =>
      chat.id === chatId
        ? { ...chat, messages: chat.messages.map(msg =>
            msg.id === msgId
              ? { ...msg, reactions: [...(msg.reactions || []), emoji] }
              : msg
          ) }
        : chat
    ));
  };

  // Voice mail state
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL, setAudioURL] = useState('');
  const mediaRecorderRef = useRef(null);

  // Start/stop recording
  const startRecording = async () => {
    setIsRecording(true);
    setAudioBlob(null);
    setAudioURL('');
    if (navigator.mediaDevices && window.MediaRecorder) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new window.MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      let chunks = [];
      mediaRecorder.ondataavailable = e => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioURL(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.start();
    }
  };
  const stopRecording = () => {
    setIsRecording(false);
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
  };
  const sendVoiceMessage = () => {
    if (!audioBlob || !selectedChat) return;
    const newMessage = {
      id: Date.now(),
      text: '',
      sender: 'me',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      voice: audioURL,
      reactions: [],
    };
    setChats(prev => prev.map(chat =>
      chat.id === selectedChat.id
        ? { ...chat, messages: [...chat.messages, newMessage], lastMessage: 'Voice message' }
        : chat
    ));
    setAudioBlob(null);
    setAudioURL('');
  };

  // Add state for editing messages
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState('');

  // Edit message function
  const editMessage = (chatId, msgId, newText) => {
    setChats(prev => prev.map(chat =>
      chat.id === chatId
        ? { ...chat, messages: chat.messages.map(msg =>
            msg.id === msgId ? { ...msg, text: newText, edited: true } : msg
          ) }
        : chat
    ));
    setEditingMsgId(null);
    setEditingMsgText('');
  };

  // Delete message function
  const deleteMessage = (chatId, msgId) => {
    setChats(prev => prev.map(chat =>
      chat.id === chatId
        ? { ...chat, messages: chat.messages.filter(msg => msg.id !== msgId) }
        : chat
    ));
  };

  // Fetch chats from backend on mount
  useEffect(() => {
    fetch('http://localhost:4000/api/chats')
      .then(res => res.json())
      .then(data => setChats(data))
      .catch(() => setChats([]));
  }, []);

  // Save chats to backend whenever they change
  useEffect(() => {
    fetch('http://localhost:4000/api/chats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(chats),
    });
  }, [chats]);

  const [callModal, setCallModal] = useState({ open: false, type: null });
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [callState, setCallState] = useState({ incoming: null, peer: null, stream: null, remoteStream: null, inCall: false, status: '', startTime: null });
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [callTimer, setCallTimer] = useState(0);
  const localVideo = useRef();
  const remoteVideo = useRef();
  const socketRef = useRef();
  const ringingAudio = useRef();

  // Call timer
  useEffect(() => {
    let interval;
    if (callState.inCall && callState.startTime) {
      interval = setInterval(() => {
        setCallTimer(Math.floor((Date.now() - callState.startTime) / 1000));
      }, 1000);
    } else {
      setCallTimer(0);
    }
    return () => clearInterval(interval);
  }, [callState.inCall, callState.startTime]);

  // Prevent background scroll during call
  useEffect(() => {
    if (callModal.open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [callModal.open]);

  // Ringing sound for incoming call
  useEffect(() => {
    if (callState.incoming) {
      ringingAudio.current = new window.Audio('https://cdn.pixabay.com/audio/2022/10/16/audio_12b6fae7b2.mp3');
      ringingAudio.current.loop = true;
      ringingAudio.current.play();
    } else if (ringingAudio.current) {
      ringingAudio.current.pause();
      ringingAudio.current = null;
    }
    return () => { if (ringingAudio.current) ringingAudio.current.pause(); };
  }, [callState.incoming]);

  // Connect to signaling server
  useEffect(() => {
    socketRef.current = io('ws://localhost:5000');
    socketRef.current.emit('join', user.id);
    // Incoming call offer
    socketRef.current.on('call-offer', async ({ from, offer }) => {
      setCallState(cs => ({ ...cs, incoming: { from, offer } }));
    });
    // Call answer
    socketRef.current.on('call-answer', ({ answer }) => {
      callState.peer && callState.peer.signal(answer);
    });
    // ICE candidate
    socketRef.current.on('ice-candidate', ({ candidate }) => {
      callState.peer && callState.peer.signal(candidate);
    });
    // End call
    socketRef.current.on('end-call', () => {
      endCall();
    });
    return () => socketRef.current.disconnect();
    // eslint-disable-next-line
  }, [user.id]);

  // Start call (as caller)
  const startCall = async (type) => {
    setCallModal({ open: true, type });
    setCallState(cs => ({ ...cs, status: 'Ringing...' }));
    const stream = await navigator.mediaDevices.getUserMedia({ video: type === 'video', audio: true });
    const peer = new Peer({ initiator: true, trickle: false, stream });
    peer.on('signal', data => {
      if (data.type === 'offer') {
        socketRef.current.emit('call-offer', { to: getOtherUserId(), offer: data, from: user.id });
      } else if (data.candidate) {
        socketRef.current.emit('ice-candidate', { to: getOtherUserId(), candidate: data, from: user.id });
      }
    });
    peer.on('stream', remoteStream => {
      setCallState(cs => ({ ...cs, remoteStream, status: 'Connected', startTime: Date.now() }));
      if (remoteVideo.current) remoteVideo.current.srcObject = remoteStream;
    });
    setCallState({ incoming: null, peer, stream, remoteStream: null, inCall: true, status: 'Ringing...', startTime: null });
    if (localVideo.current) localVideo.current.srcObject = stream;
  };

  // Accept call (as callee)
  const acceptCall = async () => {
    const { from, offer } = callState.incoming;
    setCallModal({ open: true, type: offer.type === 'offer' && offer.sdp.includes('video') ? 'video' : 'voice' });
    setCallState(cs => ({ ...cs, status: 'Connecting...' }));
    const stream = await navigator.mediaDevices.getUserMedia({ video: offer.sdp.includes('video'), audio: true });
    const peer = new Peer({ initiator: false, trickle: false, stream });
    peer.on('signal', data => {
      if (data.type === 'answer') {
        socketRef.current.emit('call-answer', { to: from, answer: data, from: user.id });
      } else if (data.candidate) {
        socketRef.current.emit('ice-candidate', { to: from, candidate: data, from: user.id });
      }
    });
    peer.on('stream', remoteStream => {
      setCallState(cs => ({ ...cs, remoteStream, status: 'Connected', startTime: Date.now() }));
      if (remoteVideo.current) remoteVideo.current.srcObject = remoteStream;
    });
    peer.signal(offer);
    setCallState(cs => ({ ...cs, peer, stream, remoteStream: null, inCall: true, incoming: null, status: 'Connecting...', startTime: null }));
    if (localVideo.current) localVideo.current.srcObject = stream;
  };

  // Decline call
  const declineCall = () => {
    setCallState(cs => ({ ...cs, incoming: null }));
  };

  // End call
  const endCall = () => {
    if (callState.peer) callState.peer.destroy();
    if (callState.stream) callState.stream.getTracks().forEach(t => t.stop());
    socketRef.current.emit('end-call', { to: getOtherUserId(), from: user.id });
    setCallModal({ open: false, type: null });
    setCallState({ incoming: null, peer: null, stream: null, remoteStream: null, inCall: false, status: '', startTime: null });
  };

  // Get other user ID for 1-1 chat
  const getOtherUserId = () => selectedChat && selectedChat.members.find(id => id !== user.id);

  // Fetch blocked users on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch('http://localhost:4000/api/update-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    })
      .then(res => res.json())
      .then(data => setBlockedUsers(data.user.blockedUsers || []));
  }, []);

  // Pin/unpin, mute/unmute, block/unblock chat actions
  const chatAction = async (chatId, action) => {
    const token = localStorage.getItem('token');
    await fetch('http://localhost:4000/api/chat-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ chatId, action }),
    });
    // Refetch chats
    fetch('http://localhost:4000/api/chats', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => setChats(data));
  };
  const blockUser = async (userId, action) => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:4000/api/block-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId, action }),
    });
    const data = await res.json();
    setBlockedUsers(data.blockedUsers);
  };

  // Sort chats: pinned first
  const sortedChats = [...chats].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  const ChatList = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-gray-800">
        <div className="relative">
          <input
            type="text"
            placeholder="Search conversations..."
            className="w-full pl-4 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
            disabled
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {sortedChats.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No conversations yet. Start a new chat!</div>
        ) : (
          sortedChats.map(chat => (
            <div
              key={chat.id}
              onClick={() => setSelectedChat(chat)}
              className={`p-4 border-b border-gray-800 hover:bg-gray-800 cursor-pointer transition-colors ${
                selectedChat?.id === chat.id ? 'bg-gray-800' : ''
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-red-700 rounded-full flex items-center justify-center text-xl">
                  {chat.avatar || <User />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-white font-medium truncate">{chat.name}</h3>
                    <span className="text-xs text-gray-400">{chat.time}</span>
                  </div>
                  <p className="text-sm text-gray-400 truncate">{chat.lastMessage}</p>
                </div>
                {/* Pin icon */}
                {chat.pinned && <span title="Pinned" className="text-yellow-400 ml-2">📌</span>}
                {/* Muted icon */}
                {chat.muted && <span title="Muted" className="text-gray-400 ml-2">🔕</span>}
                {/* Unread badge */}
                {unread[chat.id] > 0 && !chat.muted && (
                  <div className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {unread[chat.id]}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const [searchTerm, setSearchTerm] = useState('');

  const ChatWindow = () => (
    <div className="flex flex-col h-full">
      {selectedChat ? (
        <>
          <div className="p-4 border-b border-gray-800 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-red-700 rounded-full flex items-center justify-center">
                {selectedChat.avatar || <User />}
              </div>
              <div>
                <h3 className="text-white font-medium">{selectedChat.name}</h3>
              </div>
            </div>
            <div className="flex space-x-2 items-center">
              <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors" onClick={() => startCall('voice')}>
                <Phone className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors" onClick={() => startCall('video')}>
                <Video className="w-5 h-5" />
              </button>
              {/* More menu */}
              <div className="relative group">
                <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors">
                  <MoreVertical className="w-5 h-5" />
                </button>
                <div className="absolute right-0 mt-2 w-40 bg-gray-800 border border-gray-700 rounded shadow-lg z-10 hidden group-hover:block">
                  <button className="block w-full text-left px-4 py-2 hover:bg-gray-700 text-white" onClick={() => chatAction(selectedChat.id, selectedChat.pinned ? 'unpin' : 'pin')}>{selectedChat.pinned ? 'Unpin Chat' : 'Pin Chat'}</button>
                  <button className="block w-full text-left px-4 py-2 hover:bg-gray-700 text-white" onClick={() => chatAction(selectedChat.id, selectedChat.muted ? 'unmute' : 'mute')}>{selectedChat.muted ? 'Unmute Notifications' : 'Mute Notifications'}</button>
                  {/* Block/unblock user (for 1-1 chats) */}
                  {!selectedChat.isGroup && (
                    <button className="block w-full text-left px-4 py-2 hover:bg-gray-700 text-white" onClick={() => blockUser(selectedChat.members.find(id => id !== user.id), blockedUsers.includes(selectedChat.members.find(id => id !== user.id)) ? 'unblock' : 'block')}>
                      {blockedUsers.includes(selectedChat.members.find(id => id !== user.id)) ? 'Unblock User' : 'Block User'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          {/* Call modal */}
          {callModal.open && callState.inCall && (
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
              <div className="bg-gray-900 p-8 rounded-lg shadow-lg text-center w-full max-w-md">
                <h2 className="text-xl font-bold mb-2">{callModal.type === 'voice' ? 'Voice Call' : 'Video Call'}</h2>
                <div className="flex flex-col items-center mb-2">
                  <div className="flex items-center mb-2">
                    <video ref={localVideo} autoPlay muted playsInline className="w-24 h-24 bg-black rounded mr-2" style={{ display: callModal.type === 'video' ? 'block' : 'none' }} />
                    <video ref={remoteVideo} autoPlay playsInline className="w-24 h-24 bg-black rounded" style={{ display: callModal.type === 'video' ? 'block' : 'none' }} />
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-white font-semibold">{selectedChat?.name}</span>
                    {selectedChat?.avatar && <span className="text-2xl ml-2">{selectedChat.avatar}</span>}
                  </div>
                  <div className="text-gray-400 text-sm mb-2">{callState.status} {callState.status === 'Connected' && callTimer > 0 && (<span> | {Math.floor(callTimer/60)}:{('0'+(callTimer%60)).slice(-2)}</span>)}</div>
                </div>
                <div className="flex justify-center gap-4 mb-2">
                  <button className={`p-2 rounded-full ${micOn ? 'bg-green-600' : 'bg-gray-600'} text-white`} onClick={toggleMic}>{micOn ? '🎤' : '🔇'}</button>
                  {callModal.type === 'video' && (
                    <button className={`p-2 rounded-full ${camOn ? 'bg-green-600' : 'bg-gray-600'} text-white`} onClick={toggleCam}>{camOn ? '📷' : '🚫'}</button>
                  )}
                  <button className="p-2 rounded-full bg-red-600 text-white" onClick={endCall}>⏹️</button>
                </div>
              </div>
            </div>
          )}
          <div className="p-2 bg-gray-900 flex items-center gap-2">
            <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search messages..." className="flex-1 px-3 py-2 rounded bg-gray-800 text-white" />
            {searchTerm && <button className="text-red-400" onClick={() => setSearchTerm('')}>Clear</button>}
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar transition-all duration-300">
            {selectedChat.messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl shadow-md transition-all duration-200 ${
                  msg.sender === 'me'
                    ? 'bg-gradient-to-r from-red-500 to-red-700 text-white self-end'
                    : 'bg-gray-800 text-white self-start'
                }`}>
                  {/* Voice message */}
                  {msg.voice && (
                    <audio controls src={msg.voice} className="mb-2 w-full rounded" />
                  )}
                  {/* File/image */}
                  {msg.file ? (
                    msg.file.isImage ? (
                      <div className="mb-2 flex flex-col items-end">
                        <img src={msg.file.url} alt={msg.file.name} className="max-w-[200px] max-h-[200px] rounded mb-1" />
                        <a
                          href={msg.file.url}
                          download={msg.file.name}
                          className="text-xs text-blue-200 underline hover:text-blue-400"
                          style={{alignSelf: 'flex-end'}}
                        >
                          Download Image
                        </a>
                      </div>
                    ) : (
                      // Check if it's a video file
                      msg.file.url.startsWith('data:video') ? (
                        <div className="mb-2 flex flex-col items-end">
                          <video controls src={msg.file.url} className="max-w-[200px] max-h-[200px] rounded mb-1" />
                          <a
                            href={msg.file.url}
                            download={msg.file.name}
                            className="text-xs text-blue-200 underline hover:text-blue-400"
                            style={{alignSelf: 'flex-end'}}
                          >
                            Download Video
                          </a>
                        </div>
                      ) : (
                        <a href={msg.file.url} download={msg.file.name} className="flex items-center space-x-2 text-blue-200 underline mb-2"><FileIcon className="w-4 h-4" /> <span>{msg.file.name}</span></a>
                      )
                    )
                  ) : null}
                  {/* Edit mode */}
                  {editingMsgId === msg.id ? (
                    <div className="flex flex-col gap-2">
                      <input
                        className="px-2 py-1 rounded text-black"
                        value={editingMsgText}
                        onChange={e => setEditingMsgText(e.target.value)}
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button className="px-2 py-1 bg-green-600 rounded text-white" onClick={() => editMessage(selectedChat.id, msg.id, editingMsgText)}>Save</button>
                        <button className="px-2 py-1 bg-gray-600 rounded text-white" onClick={() => { setEditingMsgId(null); setEditingMsgText(''); }}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {msg.text && <p>{msg.text} {msg.edited && <span className="text-xs text-gray-300">(edited)</span>}</p>}
                    </>
                  )}
                  <div className="flex items-center mt-1 space-x-1">
                    <p className={`text-xs ${msg.sender === 'me' ? 'text-red-100' : 'text-gray-400'}`}>{msg.time}</p>
                    {/* Reactions */}
                    {msg.reactions && msg.reactions.length > 0 && (
                      <span className="ml-2 flex space-x-1 animate-pop-in">
                        {msg.reactions.map((r, i) => <span key={i}>{r}</span>)}
                      </span>
                    )}
                    {/* Add reaction buttons */}
                    {emojiList.map(emoji => (
                      <button key={emoji} className="text-xs hover:scale-125 transition-transform" onClick={() => addReaction(selectedChat.id, msg.id, emoji)}>{emoji}</button>
                    ))}
                    {/* Edit/Delete buttons for 'me' */}
                    {msg.sender === 'me' && editingMsgId !== msg.id && (
                      <>
                        <button className="text-xs text-yellow-200 hover:text-yellow-400 ml-2" onClick={() => { setEditingMsgId(msg.id); setEditingMsgText(msg.text); }}>Edit</button>
                        <button className="text-xs text-red-200 hover:text-red-400 ml-1" onClick={() => deleteMessage(selectedChat.id, msg.id)}>Delete</button>
                      </>
                    )}
                    {isAdmin && (
                      <button className="text-xs text-red-400 hover:text-red-600 ml-2" onClick={() => handleAdminDeleteMessage(selectedChat.id, msg.id)}>Delete (Admin)</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="p-4 border-t border-gray-800 flex flex-col gap-2">
            <div className="flex items-center space-x-2">
              <label className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors cursor-pointer">
                <input type="file" className="hidden" onChange={handleFileSend} />
                <ImageIcon className="w-5 h-5" />
              </label>
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <button className="absolute right-3 top-3 text-gray-400 hover:text-white">
                  <Smile className="w-5 h-5" />
                </button>
              </div>
              <button
                onClick={sendMessage}
                className="p-3 bg-gradient-to-r from-red-500 to-red-700 text-white rounded-lg hover:from-red-600 hover:to-red-800 transition-all"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            {/* Voice mail controls */}
            <div className="flex items-center space-x-2 mt-2">
              {!isRecording ? (
                <button onClick={startRecording} className="p-2 bg-pink-500 hover:bg-pink-600 rounded-full text-white transition-all flex items-center gap-1"><svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" /></svg> Record Voice</button>
              ) : (
                <button onClick={stopRecording} className="p-2 bg-red-600 hover:bg-red-700 rounded-full text-white transition-all flex items-center gap-1 animate-pulse">Stop</button>
              )}
              {audioURL && (
                <>
                  <audio controls src={audioURL} className="rounded" />
                  <button onClick={sendVoiceMessage} className="p-2 bg-green-500 hover:bg-green-600 rounded text-white">Send</button>
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <MessageCircle className="w-16 h-16 text-gray-600 mx-auto mb-4 animate-fade-in" />
            <h3 className="text-xl font-semibold text-gray-400 mb-2">No conversation selected</h3>
            <p className="text-gray-500">Start a new chat to begin messaging</p>
          </div>
        </div>
      )}
    </div>
  );

  // Mute/unmute mic
  const toggleMic = () => {
    if (callState.stream) {
      callState.stream.getAudioTracks().forEach(track => { track.enabled = !micOn; });
      setMicOn(m => !m);
    }
  };
  // Toggle camera
  const toggleCam = () => {
    if (callState.stream) {
      callState.stream.getVideoTracks().forEach(track => { track.enabled = !camOn; });
      setCamOn(c => !c);
    }
  };

  const [groupPeers, setGroupPeers] = useState({}); // { userId: Peer }
  const [groupStreams, setGroupStreams] = useState({}); // { userId: MediaStream }
  const [groupCallRoom, setGroupCallRoom] = useState(null);
  const [groupCallUsers, setGroupCallUsers] = useState([]);

  // Join group call room
  const joinGroupCall = async (roomId) => {
    setGroupCallRoom(roomId);
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    setGroupStreams(gs => ({ ...gs, [user.id]: stream }));
    socketRef.current.emit('join-room', { roomId, userId: user.id });
    // Listen for room users
    socketRef.current.on('room-users', users => {
      setGroupCallUsers(users);
      // Connect to new users
      users.forEach(uid => {
        if (uid !== user.id && !groupPeers[uid]) {
          const peer = new Peer({ initiator: true, trickle: false, stream });
          peer.on('signal', data => {
            if (data.type === 'offer') socketRef.current.emit('group-call-offer', { roomId, from: user.id, offer: data });
            else if (data.candidate) socketRef.current.emit('group-ice-candidate', { roomId, from: user.id, candidate: data });
          });
          peer.on('stream', remoteStream => {
            setGroupStreams(gs => ({ ...gs, [uid]: remoteStream }));
          });
          setGroupPeers(gp => ({ ...gp, [uid]: peer }));
        }
      });
    });
    // Listen for offers/answers/candidates
    socketRef.current.on('group-call-offer', ({ from, offer }) => {
      if (from !== user.id && !groupPeers[from]) {
        const peer = new Peer({ initiator: false, trickle: false, stream });
        peer.on('signal', data => {
          if (data.type === 'answer') socketRef.current.emit('group-call-answer', { roomId, from: user.id, answer: data });
          else if (data.candidate) socketRef.current.emit('group-ice-candidate', { roomId, from: user.id, candidate: data });
        });
        peer.on('stream', remoteStream => {
          setGroupStreams(gs => ({ ...gs, [from]: remoteStream }));
        });
        peer.signal(offer);
        setGroupPeers(gp => ({ ...gp, [from]: peer }));
      }
    });
    socketRef.current.on('group-call-answer', ({ from, answer }) => {
      if (groupPeers[from]) groupPeers[from].signal(answer);
    });
    socketRef.current.on('group-ice-candidate', ({ from, candidate }) => {
      if (groupPeers[from]) groupPeers[from].signal(candidate);
    });
  };
  // Leave group call
  const leaveGroupCall = () => {
    if (groupCallRoom) socketRef.current.emit('leave-room', { roomId: groupCallRoom, userId: user.id });
    Object.values(groupPeers).forEach(peer => peer.destroy());
    Object.values(groupStreams).forEach(stream => stream.getTracks().forEach(t => t.stop()));
    setGroupPeers({});
    setGroupStreams({});
    setGroupCallRoom(null);
    setGroupCallUsers([]);
  };

  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const screenTrackRef = useRef(null);

  // Start screen sharing
  const startScreenShare = async () => {
    if (!callState.inCall && !groupCallRoom) return;
    const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    const screenTrack = screenStream.getVideoTracks()[0];
    screenTrackRef.current = screenTrack;
    // Replace video track in local stream
    if (callState.stream) {
      const sender = callState.peer && callState.peer._pc.getSenders().find(s => s.track && s.track.kind === 'video');
      if (sender) sender.replaceTrack(screenTrack);
      if (localVideo.current) localVideo.current.srcObject = screenStream;
    }
    // For group call, replace in all peers
    if (groupCallRoom) {
      Object.values(groupPeers).forEach(peer => {
        const sender = peer._pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) sender.replaceTrack(screenTrack);
      });
      if (localVideo.current) localVideo.current.srcObject = screenStream;
    }
    setIsScreenSharing(true);
    screenTrack.onended = stopScreenShare;
  };
  // Stop screen sharing
  const stopScreenShare = () => {
    if (!callState.inCall && !groupCallRoom) return;
    if (screenTrackRef.current) screenTrackRef.current.stop();
    // Restore camera
    navigator.mediaDevices.getUserMedia({ video: true }).then(camStream => {
      const camTrack = camStream.getVideoTracks()[0];
      if (callState.stream) {
        const sender = callState.peer && callState.peer._pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) sender.replaceTrack(camTrack);
        if (localVideo.current) localVideo.current.srcObject = callState.stream;
      }
      if (groupCallRoom) {
        Object.values(groupPeers).forEach(peer => {
          const sender = peer._pc.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) sender.replaceTrack(camTrack);
        });
        if (localVideo.current) localVideo.current.srcObject = groupStreams[user.id];
      }
    });
    setIsScreenSharing(false);
  };

  // Mark messages as read when chat is opened
  useEffect(() => {
    if (!selectedChat || !selectedChat.messages) return;
    const unreadMsgIds = selectedChat.messages.filter(m => m.sender !== 'me' && (!m.readBy || !m.readBy.includes(user.id))).map(m => m.id);
    if (unreadMsgIds.length === 0) return;
    const token = localStorage.getItem('token');
    fetch('http://localhost:4000/api/mark-read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ chatId: selectedChat.id, messageIds: unreadMsgIds }),
    });
  }, [selectedChat, user.id]);

  // Admin detection
  const isAdmin = user && user.role === 'admin';

  // Admin delete message handler
  const handleAdminDeleteMessage = async (chatId, messageId) => {
    const token = localStorage.getItem('token');
    try {
      await fetch('http://localhost:4000/api/admin/delete-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ chatId, messageId })
      });
      // Refetch chats
      fetch('http://localhost:4000/api/chats', { headers: { Authorization: `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => setChats(data));
    } catch (e) {
      alert('Admin delete failed');
    }
  };

  // Admin block/unblock user handler
  const handleAdminBlockUser = async (userId, action) => {
    const token = localStorage.getItem('token');
    try {
      await fetch('http://localhost:4000/api/admin/block-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId, action })
      });
      // Optionally refetch users or update UI
      alert(`User ${action}ed successfully`);
    } catch (e) {
      alert('Admin block/unblock failed');
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'love' ? 'bg-pink-100' : theme === 'dark' ? 'bg-gray-900' : 'bg-white'} text-white`}>
      <div className="flex h-screen">
        {/* Sidebar */}
        <div className={`w-80 ${theme === 'love' ? 'bg-pink-200 border-pink-400' : 'bg-gray-900 border-gray-800'} border-r flex flex-col`}>
          <div className="p-4 border-b flex items-center justify-between" style={theme === 'love' ? {borderColor: '#f472b6'} : {}}>
            <h1 className={`text-2xl font-bold bg-clip-text text-transparent ${theme === 'love' ? 'bg-gradient-to-r from-pink-500 to-red-400' : 'bg-gradient-to-r from-red-500 to-red-700'}`}>
              DREAM LINK
            </h1>
            <button
              className={`ml-2 p-2 rounded-full ${theme === 'love' ? 'bg-pink-300 text-pink-700 border-pink-400' : 'bg-gray-800 text-red-400 border-gray-700'} border`}
              title="Account"
              onClick={onShowAccount}
            >
              {user.avatar && user.avatar.startsWith('data:') ? (
                <img src={user.avatar} alt="avatar" className="w-6 h-6 rounded-full" />
              ) : (
                <span className="text-xl">{user.avatar}</span>
              )}
            </button>
          </div>
          <ThemeAndBg />
          <div className="flex border-b" style={theme === 'love' ? {borderColor: '#f472b6'} : {}}>
            <button
              onClick={() => setActiveTab('chats')}
              className={`flex-1 p-3 text-center transition-colors ${
                activeTab === 'chats' ? (theme === 'love' ? 'text-pink-500 border-b-2 border-pink-500' : 'text-red-400 border-b-2 border-red-400') : 'text-gray-400 hover:text-white'
              }`}
            >
              <MessageCircle className="w-5 h-5 mx-auto mb-1" />
              <span className="text-xs">Chats</span>
            </button>
            <button
              onClick={() => setActiveTab('contacts')}
              className={`flex-1 p-3 text-center transition-colors ${
                activeTab === 'contacts' ? (theme === 'love' ? 'text-pink-500 border-b-2 border-pink-500' : 'text-red-400 border-b-2 border-red-400') : 'text-gray-400 hover:text-white'
              }`}
            >
              <Users className="w-5 h-5 mx-auto mb-1" />
              <span className="text-xs">Contacts</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex-1 p-3 text-center transition-colors ${
                activeTab === 'settings' ? (theme === 'love' ? 'text-pink-500 border-b-2 border-pink-500' : 'text-red-400 border-b-2 border-red-400') : 'text-gray-400 hover:text-white'
              }`}
            >
              <Settings className="w-5 h-5 mx-auto mb-1" />
              <span className="text-xs">Settings</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="flex space-x-2 p-2">
              <button onClick={() => setShowNewChat(true)} className={`flex-1 py-2 rounded ${theme === 'love' ? 'bg-pink-400 text-pink-900 hover:bg-pink-500' : 'bg-red-500 text-white hover:bg-red-600'}`}>+ New Chat</button>
              <button onClick={() => setShowNewGroup(true)} className={`flex-1 py-2 rounded ${theme === 'love' ? 'bg-pink-400 text-pink-900 hover:bg-pink-500' : 'bg-red-500 text-white hover:bg-red-600'}`}>+ New Group</button>
            </div>
            <FriendRequests />
            {activeTab === 'chats' && <ChatList />}
            {activeTab === 'contacts' && (
              <div className="p-4 text-center text-gray-400">
                <Users className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                <p>Contacts feature coming soon!</p>
              </div>
            )}
            {activeTab === 'settings' && (
              <div className="p-4 text-center text-gray-400">
                <Settings className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                <p>Settings feature coming soon!</p>
              </div>
            )}
          </div>
        </div>
        {/* Main Chat Area */}
        <div className={`flex-1 flex flex-col ${chatBg}`}>
          <ChatWindow />
        </div>
      </div>
      {showNewChat && <NewChatModal />}
      {showNewGroup && <NewGroupModal />}
    </div>
  );
};

export default SocialApp; 