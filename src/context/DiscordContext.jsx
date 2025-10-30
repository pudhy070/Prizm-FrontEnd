import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Client } from '@stomp/stompjs';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext'; // AuthContext에서 useAuth 훅을 가져옵니다.
import SockJS from 'sockjs-client';

const DiscordContext = createContext();

const BASE_API_URL = 'http://localhost:8080/api'; // Spring Boot
const AI_API_URL = 'http://localhost:8000/ai';   // FastAPI
const DiscordLogic = ({ children }) => {
  const { user: currentUser, isAuthenticated } = useAuth(); // AuthContext에서 사용자 정보와 인증 상태를 가져옵니다.
  const [servers, setServers] = useState([]);
  const [currentServer, setCurrentServer] = useState(null);
  const [channels, setChannels] = useState([]);
  const [currentChannel, setCurrentChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [collapsedCategories, setCollapsedCategories] = useState({});
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(false);
  const [currentThread, setCurrentThread] = useState(null);
  const [stompClient, setStompClient] = useState(null); // WebSocket 클라이언트 상태
  const [connectionStatus, setConnectionStatus] = useState('connected'); // 'connected', 'connecting', 'disconnected'
  // const [currentUser, setCurrentUser] = useState(null); // 더 이상 필요 없으므로 주석 처리 또는 제거
  const [emojis] = useState(['👍', '❤️', '😂', '🤔', '🔥']); // 이모지 데이터 추가

  const params = useParams();
  const navigate = useNavigate();

  // URL 파라미터 변경 감지 -> currentServer, currentChannel 업데이트
  useEffect(() => {
    const { serverId, channelId } = params;
    if (serverId && servers.length > 0) {
      const server = servers.find(s => String(s.id) === serverId);
      if (server && (!currentServer || String(currentServer.id) !== serverId)) {
        setCurrentServer(server);
      }
    }
    if (channelId && channels.length > 0) {
      const channel = channels.find(c => String(c.id) === channelId);
      if (channel && (!currentChannel || String(currentChannel.id) !== channelId)) {
        setCurrentChannel(channel);
      }
    }
  }, [params, servers, channels]);

  const fetchServers = useCallback(async () => { 
    if (!isAuthenticated) return; // 인증된 경우에만 서버 목록을 가져옵니다.
    const token = localStorage.getItem('authToken'); 
    if (!token) return;

    try {
      const response = await axios.get(`${BASE_API_URL}/servers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setServers(response.data);

      // URL에 serverId가 없으면 첫 서버로 이동
      if (response.data.length > 0 && !params.serverId) {
        navigate(`/channels/${response.data[0].id}/${response.data[0].channels[0]?.id || 'none'}`);
      }
    } catch (error) {
      console.error("서버 목록 로드 실패:", error);
    }
  }, [navigate, params.serverId, isAuthenticated]); // isAuthenticated를 의존성 배열에 추가

  const fetchChannels = useCallback(async (serverId) => {
    if (!serverId) {
      setChannels([]);
      return;
    }
    const token = localStorage.getItem('authToken');
    try {
      const response = await axios.get(`${BASE_API_URL}/servers/${serverId}/channels`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setChannels(response.data);

      // URL에 channelId가 없거나 유효하지 않으면 첫 채널로 이동
      if (response.data.length > 0 && (!params.channelId || !response.data.some(c => String(c.id) === params.channelId))) {
        navigate(`/channels/${serverId}/${response.data[0].id}`);
      }
    } catch (error) {
      console.error(`채널 목록 로드 실패 (Server ID: ${serverId}):`, error);
    }
  }, [navigate, params.channelId]);

  const fetchRoles = useCallback(async (serverId) => {
    if (!serverId) return;
    const token = localStorage.getItem('authToken');
    try {
      const response = await axios.get(`${BASE_API_URL}/servers/${serverId}/roles`, { headers: { Authorization: `Bearer ${token}` } });
      setRoles(response.data);
    } catch (error) {
      console.error("역할 목록 로드 실패:", error);
    }
  }, []);

  const fetchMembers = useCallback(async (serverId) => {
    if (!serverId) return;
    const token = localStorage.getItem('authToken');
    try {
      const response = await axios.get(`${BASE_API_URL}/servers/${serverId}/members`, { headers: { Authorization: `Bearer ${token}` } });
      setMembers(response.data);
    } catch (error) {
      console.error("멤버 목록 로드 실패:", error);
    }
  }, []);

  const createRole = useCallback(async (serverId, roleData) => {
    const token = localStorage.getItem('authToken');
    const response = await axios.post(`${BASE_API_URL}/servers/${serverId}/roles`, roleData, { headers: { Authorization: `Bearer ${token}` } });
    setRoles(prev => [...prev, response.data]);
    return response.data;
  }, []);

  const updateRole = useCallback(async (serverId, roleId, roleData) => {
    const token = localStorage.getItem('authToken');
    const response = await axios.put(`${BASE_API_URL}/servers/${serverId}/roles/${roleId}`, roleData, { headers: { Authorization: `Bearer ${token}` } });
    setRoles(prev => prev.map(r => r.id === roleId ? response.data : r));
    return response.data;
  }, []);

  const deleteRole = useCallback(async (serverId, roleId) => {
    const token = localStorage.getItem('authToken');
    await axios.delete(`${BASE_API_URL}/servers/${serverId}/roles/${roleId}`, { headers: { Authorization: `Bearer ${token}` } });
    setRoles(prev => prev.filter(r => r.id !== roleId));
  }, []);

  const createWorkspace = useCallback(async (name) => {
    const token = localStorage.getItem('authToken');
    if (!token) return;

    try {
      const response = await axios.post(`${BASE_API_URL}/servers`, { name }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const newServer = response.data;
      setServers(prev => [...prev, newServer]);
      navigate(`/channels/${newServer.id}/${newServer.channels[0]?.id || 'none'}`);
    } catch (error) {
      console.error("워크스페이스 생성 실패:", error);
      alert("워크스페이스 생성에 실패했습니다.");
    }
  }, [navigate]);

  const deleteServer = useCallback(async (serverId) => {
    const token = localStorage.getItem('authToken');
    if (!token || !serverId) return;

    try {
      await axios.delete(`${BASE_API_URL}/servers/${serverId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setServers(prev => prev.filter(s => s.id !== serverId));
      if (currentServer?.id === serverId) {
        const nextServer = servers.find(s => s.id !== serverId);
        navigate(nextServer ? `/channels/${nextServer.id}/${nextServer.channels[0]?.id || 'none'}` : '/');
      }
      alert("서버가 성공적으로 삭제되었습니다.");
    } catch (error) {
      console.error("서버 삭제 실패:", error);
      alert("서버 삭제에 실패했습니다.");
    }
  }, [servers, currentServer, navigate]);

  const createChannel = useCallback(async (channelName, type = 'TEXT') => {
    if (!currentServer) return false;

    const token = localStorage.getItem('authToken');
    if (!token) return false;

    try {
      const response = await axios.post(`${BASE_API_URL}/servers/${currentServer.id}/channels`, {
        name: channelName.toLowerCase().replace(/\s/g, '-'),
        type: type
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const newChannel = response.data;
      setChannels(prev => [...prev, newChannel]);
      navigate(`/channels/${currentServer.id}/${newChannel.id}`);
      return true;
    } catch (error) {
      console.error("채널 생성 실패:", error);
      alert("채널 생성에 실패했습니다.");
      return false;
    }
  }, [currentServer, navigate]);

  // 서버 정보 업데이트 로직
  const updateServer = useCallback(async (serverId, { name, iconFile }) => {
    const token = localStorage.getItem('authToken');
    if (!token) return;

    try {
      const formData = new FormData();
      if (name) {
        formData.append('name', name);
      }
      if (iconFile) {
        formData.append('iconFile', iconFile);
      }
      const response = await axios.put(`${BASE_API_URL}/servers/${serverId}`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      const updatedServer = response.data;

      setServers(prev => prev.map(s => s.id === serverId ? updatedServer : s));
      if (currentServer?.id === serverId) {
        setCurrentServer(updatedServer);
      }
      return true;
    } catch (error) {
      console.error("서버 정보 업데이트 실패:", error);
      alert("서버 정보 업데이트에 실패했습니다.");
      return false;
    }
  }, [currentServer]);

  // 앱 로드 시 서버 목록 불러오기 (초기 인증 후)
  useEffect(() => {
    // 임시 인증: 실제로는 로그인 모달을 띄워야 함
    // localStorage.setItem('authToken', 'fake_token_for_dev'); // AuthContext에서 토큰을 관리합니다.
    if (isAuthenticated) { // isAuthenticated가 true일 때만 서버 목록을 가져옵니다.
      fetchServers();
    }
  }, [fetchServers]); // 이 useEffect는 마운트 시 한 번만 실행됩니다.

  // WebSocket 연결 및 구독 로직
  useEffect(() => {
    if (!currentServer || !currentUser) return;

    // 1. Stomp 클라이언트 생성
    const client = new Client({
      webSocketFactory: () => new SockJS(`${BASE_API_URL}/ws`),
      reconnectDelay: 5000, // 5초마다 재연결 시도
      debug: (str) => { // 디버깅에 유용합니다.
        // console.log(new Date(), str);
      },
      beforeConnect: () => {
        console.log('[WebSocket] 연결 시도 중...');
        setConnectionStatus('connecting');
      },
      onConnect: () => {
        console.log('[WebSocket] 연결 성공');
        setStompClient(client);
        setConnectionStatus('connected');

        // 2. 현재 서버의 모든 채널에 대해 구독 시작
        channels.forEach(channel => {
          if (channel.type === 'TEXT') {
            client.subscribe(`/topic/channel/${channel.id}`, (message) => {
              const receivedMessage = JSON.parse(message.body);
              console.log(`[WebSocket] 채널(${channel.id})로부터 메시지 수신:`, receivedMessage);
              addMessage(receivedMessage);
            });
          }
        });
      },
      onStompError: (frame) => {
        console.error('[WebSocket] STOMP 오류:', frame.headers['message'], frame.body);
      },
      onWebSocketClose: () => {
        console.log('[WebSocket] 연결 끊어짐. 재연결을 시도합니다...');
        setConnectionStatus('disconnected');
        alert("서버와 연결이 끊겼습니다. 재연결을 시도합니다.");
      },
      onWebSocketError: (event) => {
        console.error('[WebSocket] 웹소켓 오류:', event);
      }
    });

    // 3. 연결 활성화
    client.activate();

    // 4. 컴포넌트 언마운트 시 연결 종료
    return () => {
      if (client.active) {
        console.log('[WebSocket] 연결 종료');
        client.deactivate();
      }
    };
  }, [currentServer, channels, currentUser]); // 서버나 채널 목록이 바뀌면 재연결

  const sendMessage = useCallback(async (channelId, content, attachment = null) => {
    if (!stompClient || !currentUser) {
      alert("서버에 연결되지 않아 메시지를 보낼 수 없습니다.");
      return;
    }

    const messagePayload = {
      channelId: channelId,
      senderId: currentUser.id,
      content: content,
      attachment: attachment
    };

    stompClient.publish({
      destination: `/app/chat/${channelId}`,
      body: JSON.stringify(messagePayload)
    });
  }, [stompClient, currentUser]);
  
  // Spring Boot에서 받은 메시지 객체를 상태에 추가하는 함수
  const addMessage = (newMessage) => {
    console.log("[Context] addMessage 호출됨. newMessage:", newMessage);
    console.log("[Context] 현재 채널 ID:", currentChannel?.id);
    if (currentChannel && String(newMessage.channelId) === String(currentChannel.id)) {
       console.log("[Context] 채널 ID 일치 확인됨.");
       setMessages(prev => {
           const newState = [...prev.filter(m => m.id !== 'loading' && m.id !== 'error'), newMessage];
           return newState;
       });
    } else {
       console.warn("[Context] 다른 채널 메시지 수신 또는 채널 불일치:", newMessage);
    }
  };

  const fetchMessages = useCallback(async (channelId) => {
    if (!channelId) {
      setMessages([]);
      return;
    }
    const token = localStorage.getItem('authToken');
    try {
      const response = await axios.get(`${BASE_API_URL}/chat/messages/${channelId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data);
    } catch (error) {
      console.error(`메시지 목록 로드 실패 (Channel ID: ${channelId}):`, error);
      setMessages([
        { id: 'mock-1', sender: { username: 'System' }, content: `백엔드 연결에 실패하여 임시 메시지를 표시합니다. (채널 ID: ${channelId})`, timestamp: new Date().toLocaleTimeString() },
        { id: 'mock-2', sender: { username: 'TestUser' }, content: '이것은 채팅 테스트 메시지입니다.', timestamp: new Date().toLocaleTimeString() },
      ]);
    }
  }, [setMessages]);

  // 현재 서버가 변경될 때마다 채널 목록을 새로고침
  useEffect(() => {
    if (currentServer) {
      fetchChannels(currentServer.id);
      fetchRoles(currentServer.id);
      fetchMembers(currentServer.id);
    }
  }, [currentServer, fetchChannels, fetchRoles, fetchMembers]);

  // 현재 채널이 변경될 때마다 메시지 목록 로드
  useEffect(() => {
    if (currentChannel) {
      fetchMessages(currentChannel.id);
    }
  }, [currentChannel]);
  
  const openThread = (threadInfo) => {
    if (currentThread?.id === threadInfo.id) return;
    setCurrentThread(threadInfo);
  };

  const closeCurrentThread = () => {
    setCurrentThread(null);
  };

  const addThreadMessage = (newMessage) => {
    // 현재 열려있는 스레드의 메시지일 경우에만 상태 업데이트
    if (currentThread && newMessage.threadId === currentThread.id) {
      // ThreadSidebar에서 직접 메시지 상태를 관리하므로,
      // 이 함수는 WebSocket 등 외부 요인으로 메시지가 추가될 때 사용됩니다.
      // 여기서는 개념만 정의하고 실제 구현은 ThreadSidebar에서 합니다.
    }
  };

  // 카테고리 접기/펴기 토글 함수
  const toggleCategory = (categoryId) => {
    setCollapsedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  const value = {
    // 서버
    servers,
    currentServer,
    setCurrentServer: (server) => { // 서버 클릭 시 URL 변경
      if (server) {
        navigate(`/channels/${server.id}/${server.channels[0]?.id || 'none'}`);
      }
    },
    createWorkspace,
    deleteServer,
    updateServer,
    // 채널
    channels,
    currentChannel,
    setCurrentChannel: (channel) => { // 채널 클릭 시 URL 변경
      if (channel) {
        navigate(`/channels/${currentServer.id}/${channel.id}`);
      }
    },
    members,
    roles,
    fetchRoles,
    fetchMembers,
    createRole,
    updateRole,
    deleteRole,
    createChannel,
    // 메시지
    messages,
    sendMessage,
    emojis,
    addMessage,
    // AI 사이드바 및 스레드
    isAiSidebarOpen,
    setIsAiSidebarOpen,
    currentThread,
    openThread,
    closeCurrentThread,
    addThreadMessage,
    // 카테고리
    toggleCategory,
    isCategoryCollapsed: (id) => !!collapsedCategories[id],
    collapsedCategories,
    currentUser, // currentUser 추가
    connectionStatus // 연결 상태 추가
  };

  return (
      <DiscordContext.Provider value={value}>
        {children}
      </DiscordContext.Provider>
  );
};

export const DiscordProvider = ({ children }) => {
  return (
    <DiscordLogic>
      {children}
    </DiscordLogic>
  );
};

export const useDiscord = () => useContext(DiscordContext);