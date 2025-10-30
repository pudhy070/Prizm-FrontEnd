import React, { useState } from 'react';
import { useDiscord } from '../context/DiscordContext.jsx';
import CreateServerModal from './CreateServerModal.jsx';
import '../index.css';
function ServerSidebar() {
  const { servers, currentServer, setCurrentServer } = useDiscord();
  const [showCreateServerModal, setShowCreateServerModal] = useState(false);

  return (
    <div className="server-list">
      <div className="server-icon-wrapper">
        <div className="server-selection-indicator"></div>
        <div className="server-icon" title="홈" style={{ backgroundColor: '#5865f2' }}>
          <svg width="28" height="20" viewBox="0 0 28 20"><path fill="currentColor" d="M21.533 10.2c-.35 0-.653.307-.653.667v5.2c0 .359-.304.666-.654.666H7.773c-.35 0-.653-.307-.653-.666v-5.2c0-.36-.303-.667-.654-.667H4.813c-.35 0-.653.307-.653.667v5.2c0 1.44 1.187 2.666 2.613 2.666h12.454c1.426 0 2.613-1.226 2.613-2.666v-5.2c0-.36-.303-.667-.654-.667h-1.653zM14 0l-8.667 8.133V10.2h3.253v5.867h10.827V10.2h3.254L14 0z"></path></svg>
        </div>
      </div>
      <div className="server-list-divider"></div>

      {servers.map((server) => {
        const isSelected = currentServer && currentServer.id === server.id;
        return (
          <div key={server.id} className={`server-icon-wrapper ${isSelected ? 'selected' : ''}`} onClick={() => setCurrentServer(server)}>
            <div className="server-selection-indicator"></div>
            <div className="server-icon" title={server.name}>
              {server.iconUrl ? <img src={server.iconUrl} alt={server.name} /> : (server.name ? server.name.charAt(0) : '?')}
            </div>
          </div>
        );
      })}

      <div className="server-icon-wrapper">
        <div className="server-selection-indicator"></div>
        <div className="server-icon action-icon" title="서버 추가하기" onClick={() => setShowCreateServerModal(true)}>
          <svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M20 11.1111H12.8889V4H11.1111V11.1111H4V12.8889H11.1111V20H12.8889V12.8889H20V11.1111Z"></path></svg>
        </div>
      </div>

      <div className="server-icon-wrapper">
        <div className="server-selection-indicator"></div>
        <div className="server-icon action-icon" title="공개 서버 탐색하기" onClick={() => alert('서버 탐색 기능은 현재 개발 중입니다.')}>
          <svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M12 10.9C11.39 10.9 10.9 11.39 10.9 12C10.9 12.61 11.39 13.1 12 13.1C12.61 13.1 13.1 12.61 13.1 12C13.1 11.39 12.61 10.9 12 10.9ZM12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM14.19 14.19L6 18L9.81 9.81L18 6L14.19 14.19Z"></path></svg>
        </div>
      </div>

      {showCreateServerModal && <CreateServerModal onClose={() => setShowCreateServerModal(false)} />}
    </div>
  );
}

export default ServerSidebar;