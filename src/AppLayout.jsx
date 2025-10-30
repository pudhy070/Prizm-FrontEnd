import React from 'react';
import { useDiscord } from './context/DiscordContext';
import ChatArea from './components/ChatArea';
import ChannelSidebar from './components/ChannelSidebar';
import ServerSidebar from './components/ServerSidebar';
import AiChatSidebar from './components/AiChatSidebar';
import ThreadSidebar from './components/ThreadSidebar';
import './index.css';

function AppLayout() {
  const { isAiSidebarOpen, setIsAiSidebarOpen, currentThread, closeCurrentThread, openThread, currentChannel } = useDiscord();

  return (
    <div className="app-container" style={{ display: 'flex', height: '100vh' }}>
      <ServerSidebar />
      <ChannelSidebar />
      <div className="main-content-wrapper">
        <ChatArea key={currentChannel?.id || 'no-channel'} />
        {isAiSidebarOpen && (
          <AiChatSidebar onClose={() => setIsAiSidebarOpen(false)} />
        )}
        {currentThread && (
          <ThreadSidebar
            threadId={currentThread.id}
            threadTitle={currentThread.title}
            onClose={closeCurrentThread}
          />
        )}
      </div>
    </div>
  );
}

export default AppLayout;