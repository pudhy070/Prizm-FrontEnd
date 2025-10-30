import React, { useState, useMemo, useEffect } from 'react';
import { useDiscord } from '../context/DiscordContext.jsx';
import ServerSettingsModal from './ServerSettingsModal.jsx';
import '../index.css';

const ChannelCreationModal = ({ categoryId, onClose }) => {
    const { createChannel } = useDiscord();
    const [name, setName] = useState('');

    const handleSubmit = () => {
        if (name.trim()) {
            createChannel(name); 
            onClose();
        }
    };

    return (
        <div className="discord-modal-overlay">
            <div className="discord-modal-content" style={{ width: '300px' }}>
                <h3 style={{ marginBottom: '15px' }}>텍스트 채널 생성</h3>
                <label>채널 이름:</label>
                <input 
                    type="text" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    style={{ width: '100%', padding: '8px', margin: '5px 0 15px', borderRadius: '4px', border: 'none', backgroundColor: '#2f3136', color: 'white' }}
                />
                <button onClick={handleSubmit} className="modal-button primary">생성</button>
                <button onClick={onClose} className="modal-button secondary" style={{ marginLeft: '10px' }}>취소</button>
            </div>
        </div>
    );
};

const ServerContextMenu = ({ currentServer, deleteServer, onShowChannelCreate, onShowSettings, onClose }) => {
    const handleDelete = () => {
        if (window.confirm(`서버 "${currentServer.name}"를 삭제하시겠습니까?`)) {
            deleteServer(currentServer.id);
            onClose();
        }
    };

    return (
        <div className="context-menu-wrapper" style={{top: '50px', left: '20px'}} onMouseLeave={onClose}>
            <div className="context-menu-item" onClick={() => { onShowSettings(); onClose(); }}>
                서버 설정
            </div>
            <div className="context-menu-item" onClick={() => { onShowChannelCreate(); onClose(); }}>
                채널 만들기
            </div>
            <div className="context-menu-item" onClick={() => { console.log("활성 스레드"); onClose(); }}>
                활성 스레드
            </div>
            <div className="context-menu-item" onClick={() => { console.log("이벤트 만들기"); onClose(); }}>
                이벤트 만들기
            </div>
            <div className="context-menu-item" onClick={() => { console.log("모든 채널 표시하기"); onClose(); }}>
                모든 채널 표시하기
            </div>
            <div className="context-menu-item" onClick={() => { console.log("서버별 프로필 수정하기"); onClose(); }}>
                서버별 프로필 수정하기
            </div>
            <div className="context-menu-divider"></div>
            <div className="context-menu-item red-text" onClick={handleDelete}>
                서버 삭제
            </div>
        </div>
    );
};

function ChannelSidebar() {
  const { 
    currentServer, channels, setCurrentChannel,
    toggleCategory, isCategoryCollapsed,
    deleteServer, currentUser
  } = useDiscord();

  const [showChannelCreationModal, setShowChannelCreationModal] = useState(false);
  const [showServerMenu, setShowServerMenu] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false); 

  const handleChannelClick = (channel) => {
    setCurrentChannel(channel);
  };
  
  const handleHeaderClick = (e) => {
      e.stopPropagation(); // 이벤트 버블링 방지 (중요)
      console.log("점 3개 클릭됨!"); 
      setShowServerMenu(true);
  };

  // 채널 데이터를 기반으로 카테고리 목록과 그룹화된 채널을 생성합니다.
  // useMemo를 사용하여 channels 데이터가 변경될 때만 재계산합니다.
  const { categories, groupedChannels } = useMemo(() => {
    if (!channels || channels.length === 0) {
      return { categories: [], groupedChannels: {} };
    }

    const grouped = channels.reduce((acc, channel) => {
      // 백엔드에서 categoryId가 없으면 기본 카테고리를 사용합니다.
      const categoryId = channel.categoryId || 'cat-text';
      const categoryName = channel.categoryName || '텍스트 채널';

      if (!acc[categoryId]) {
        acc[categoryId] = {
          id: categoryId,
          name: categoryName,
          channels: []
        };
      }
      acc[categoryId].channels.push(channel);
      return acc;
    }, {});

    const categoryList = Object.values(grouped).sort((a, b) => (a.name > b.name ? 1 : -1));
    const channelGroups = categoryList.reduce((acc, cat) => {
        acc[cat.id] = cat.channels;
        return acc;
    }, {});

    return { categories: categoryList, groupedChannels: channelGroups };
  }, [channels]);

  if (!currentServer) {
    return <div className="channel-sidebar" style={{ justifyContent: 'center', alignItems: 'center', color: '#96989c' }}>
      워크스페이스를 선택해주세요.
    </div>;
  }

  // 상태 값 확인 로그
  console.log("렌더링 전 상태:", { showServerMenu, showSettingsModal }); 

  return (
    <div className="channel-sidebar">
      {showChannelCreationModal && <ChannelCreationModal onClose={() => setShowChannelCreationModal(false)} />}
      
      {showSettingsModal &&
        <ServerSettingsModal
            currentServer={currentServer}
            onClose={() => setShowSettingsModal(false)}
        />
      }
      
      {showServerMenu && 
        <ServerContextMenu 
            currentServer={currentServer} 
            deleteServer={deleteServer}
            onClose={() => {
                console.log("ServerContextMenu onClose 호출됨"); // 닫기 로직 확인 로그
                setShowServerMenu(false);
            }}
            onShowChannelCreate={() => setShowChannelCreationModal(true)}
            onShowSettings={() => setShowSettingsModal(true)} 
        />
      }
      
      <div className="channel-header" onClick={handleHeaderClick}>
        {currentServer.name}
        <span className="channel-header-arrow">
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z"></path></svg>
        </span>
      </div>

      <div className="channel-list-area">
        {categories.map(category => (
          <div key={category.id}>
            <div 
              className="channel-category-header" 
              onClick={() => toggleCategory(category.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <span className={`category-toggle ${isCategoryCollapsed(category.id) ? 'collapsed' : ''}`}>▶</span>
                <span style={{ marginLeft: '4px' }}>{category.name}</span>
              </div>
              <span 
                className="channel-settings-icon" 
                style={{ visibility: 'visible' }}
                onClick={(e) => { e.stopPropagation(); setShowChannelCreationModal(true); }}
                title="채널 생성"
              >
                +
              </span>
            </div>

            {!isCategoryCollapsed(category.id) && groupedChannels[category.id]?.map((channel) => (
              <div 
                key={channel.id} 
                className="channel-item"
                onClick={() => handleChannelClick(channel)}
              >
                # {channel.name}
                
                <span className="channel-settings-icon" onClick={(e) => { e.stopPropagation(); console.log('채널 설정'); }}>
                  ⚙️
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="user-panel">
        <div className="user-avatar-wrapper">
          <div className="user-avatar"></div>
          <div className="user-info">
            <div className="user-name">{currentUser?.username || 'TestUser'}</div>
            <div className="user-status">온라인</div>
          </div>
        </div>
        <div className="user-actions">
            <button className="user-action-button" title="마이크 음소거"><svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M12 14C13.66 14 15 12.66 15 11V5C15 3.34 13.66 2 12 2C10.34 2 9 3.34 9 5V11C9 12.66 10.34 14 12 14ZM17 11C17 13.76 14.76 16 12 16C9.24 16 7 13.76 7 11H5C5 14.53 7.72 17.42 11 17.93V21H13V17.93C16.28 17.42 19 14.53 19 11H17Z"></path></svg></button> 
            <button className="user-action-button" title="헤드셋"><svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M12 1C6.48 1 2 5.48 2 11V18C2 19.11 2.9 20 4 20H8V12H4V11C4 6.58 7.58 3 12 3C16.42 3 20 6.58 20 11V12H16V20H20C21.1 20 22 19.11 22 18V11C22 5.48 17.52 1 12 1Z"></path></svg></button> 
            <button className="user-action-button" title="사용자 설정"><svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M19.14 12.94C19.06 12.43 18.93 11.94 18.78 11.47L17.85 12.13C17.96 12.39 18.06 12.66 18.14 12.94C18.21 13.22 18.26 13.5 18.29 13.79L19.33 13.53C19.27 13.33 19.21 13.14 19.14 12.94ZM12 14C13.1 14 14 13.1 14 12C14 10.9 13.1 10 12 10C10.9 10 10 10.9 10 12C10 13.1 10.9 14 12 14ZM21.41 11.53L20.47 10.87C20.32 10.4 20.14 9.93 19.93 9.5L20.7 8.6C20.89 8.41 20.93 8.14 20.82 7.91L19.09 4.93C18.98 4.7 18.71 4.63 18.5 4.74L17.37 5.21C16.94 4.91 16.48 4.65 16 4.44L15.75 3.34C15.69 3.09 15.47 2.91 15.22 2.91H12.78C12.53 2.91 12.31 3.09 12.25 3.34L12 4.44C11.52 4.65 11.06 4.91 10.63 5.21L9.5 4.74C9.29 4.63 9.02 4.7 8.91 4.93L7.18 7.91C7.07 8.14 7.11 8.41 7.3 8.6L8.07 9.5C7.86 9.93 7.68 10.4 7.53 10.87L6.59 11.53C6.36 11.64 6.29 11.91 6.4 12.12L7.62 14.31C7.73 14.52 8 14.59 8.23 14.48L9.36 13.99C9.79 14.29 10.25 14.55 10.71 14.76L10.96 15.86C11.02 16.11 11.24 16.29 11.49 16.29H13.93C14.18 16.29 14.4 16.11 14.46 15.86L14.71 14.76C15.17 14.55 15.63 14.29 16.06 13.99L17.19 14.48C17.42 14.59 17.69 14.52 17.8 14.31L19.53 11.33C19.64 11.1 19.57 10.83 19.34 10.72L18.78 10.47C18.93 9.99 19.06 9.5 19.14 9C19.21 8.72 19.26 8.44 19.29 8.15L20.33 8.41C20.27 8.61 20.21 8.8 20.14 9C20.06 9.5 19.93 10 19.78 10.47L20.72 9.81C20.95 9.7 21.02 9.43 20.91 9.2L19.18 6.22C19.07 6 18.8 6.07 18.57 6.18L17.44 6.67C17.01 6.37 16.55 6.11 16.09 5.9L15.84 4.8C15.78 4.55 15.56 4.37 15.31 4.37H12.69C12.44 4.37 12.22 4.55 12.16 4.8L11.91 5.9C11.45 6.11 10.99 6.37 10.56 6.67L9.43 6.18C9.2 6.07 8.93 6 8.82 6.22L7.09 9.2C6.98 9.43 7.05 9.7 7.28 9.81L8.22 10.47C8.07 9.99 7.94 9.5 7.86 9C7.79 8.72 7.74 8.44 7.71 8.15L6.67 8.41C6.73 8.61 6.79 8.8 6.86 9C6.94 9.5 7.07 10 7.22 10.47L6.28 9.81C6.05 9.7 5.98 9.43 6.09 9.2L7.82 6.22C7.93 6 8.2 6.07 8.43 6.18L9.56 6.67C9.99 6.37 10.45 6.11 10.91 5.9L11.16 4.8C11.22 4.55 11.44 4.37 11.69 4.37H14.31C14.56 4.37 14.78 4.55 14.84 4.8L15.09 5.9C15.55 6.11 16.01 6.37 16.44 6.67L17.57 6.18C17.8 6.07 18.07 6 18.18 6.22L19.91 9.2C20.02 9.43 19.95 9.7 19.72 9.81L18.78 10.47C18.93 10.95 19.06 11.44 19.14 11.94C19.21 12.22 19.26 12.5 19.29 12.79L20.33 12.53C20.27 12.33 20.21 12.14 20.14 11.94Z"></path></svg></button>
        </div>
      </div>
    </div>
  );
}

export default ChannelSidebar;