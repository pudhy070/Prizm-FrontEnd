import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useDiscord } from '../context/DiscordContext';
import '../index.css';

// --- 각 탭의 컨텐츠 컴포넌트 ---

// 1. 서버 프로필 탭 (기능 구현 예시)
const ProfileSettings = ({ server, onClose }) => {
    const { updateServer } = useDiscord();
    const iconInputRef = useRef(null);
    const [serverName, setServerName] = useState(server.name || '');
    const [serverIconFile, setServerIconFile] = useState(null); // File object
    const [serverIconPreview, setServerIconPreview] = useState(server.iconUrl || null); // URL for preview
    const [hasChanges, setHasChanges] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const handleNameChange = (e) => {
        setServerName(e.target.value);
        setHasChanges(true);
    };

    const handleIconChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setServerIconFile(file);
            setServerIconPreview(URL.createObjectURL(file));
            setHasChanges(true);
        }
    };

    const handleSaveChanges = async () => {
        if (!hasChanges || isSaving) return;
        setIsSaving(true);

        const success = await updateServer(server.id, {
            name: serverName,
            iconFile: serverIconFile
        });

        setIsSaving(false);
        if (success) {
            setHasChanges(false);
            setServerIconFile(null);
            onClose(); // 성공 시 모달 닫기
        }
    };

    const handleReset = () => {
        setServerName(server.name);
        setServerIconFile(null);
        setServerIconPreview(server.iconUrl || null);
        setHasChanges(false);
    };

    return (
        <div>
            <h3>서버 프로필</h3>
            <p className="settings-description">서버의 이름과 아이콘을 변경하여 개성을 표현해보세요.</p>

            <div className="settings-profile-preview">
                <div className="settings-icon-uploader" onClick={() => iconInputRef.current.click()}>
                    <input
                        type="file"
                        ref={iconInputRef}
                        style={{ display: 'none' }}
                        accept="image/*"
                        onChange={handleIconChange}
                    />
                    {serverIconPreview ? (
                        <img src={serverIconPreview} alt="Server Icon Preview" className="server-icon-preview" />
                    ) : (
                        <div className="server-icon-placeholder">{server.name.charAt(0)}</div>
                    )}
                    <div className="icon-upload-overlay">아이콘 변경</div>
                </div>
                <div className="settings-input-group" style={{ flexGrow: 1 }}>
                    <label htmlFor="server-name">서버 이름</label>
                    <input
                        id="server-name"
                        type="text"
                        className="settings-input"
                        value={serverName}
                        onChange={handleNameChange}
                    />
                </div>
            </div>

            {hasChanges && (
                <div className="settings-save-bar">
                    <span>변경사항이 있어요!</span>
                    <div>
                        <button className="settings-reset-button" onClick={handleReset}>초기화</button>
                        <button className="modal-button primary" onClick={handleSaveChanges} disabled={isSaving}>
                            {isSaving ? '저장 중...' : '변경사항 저장하기'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

// 2. 역할 관리 탭
const RoleSettings = () => {
    const { currentServer, roles, setRoles, createRole, updateRole, deleteRole, fetchRoles, fetchMembers } = useDiscord();
    const [selectedRoleId, setSelectedRoleId] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            await Promise.all([fetchRoles(currentServer.id), fetchMembers(currentServer.id)]);
            setIsLoading(false);
        };
        loadData();
    }, [currentServer.id, fetchRoles, fetchMembers]);

    useEffect(() => {
        if (!selectedRoleId && roles.length > 0) {
            setSelectedRoleId(roles[0].id);
        }
    }, [roles, selectedRoleId]);

    const selectedRole = roles.find(r => r.id === selectedRoleId);

    const handleCreateRole = async () => {
        const newRole = {
            name: 'new role',
            color: '#99aab5',
            permissions: []
        };
        const createdRole = await createRole(currentServer.id, newRole);
        setSelectedRoleId(createdRole.id);
    };

    const handleRoleChange = async (roleId, field, value) => {
        const originalRole = roles.find(r => r.id === roleId);
        const updatedRoleData = { ...originalRole, [field]: value };
        
        // Optimistic UI update
        setRoles(prev => prev.map(r => r.id === roleId ? updatedRoleData : r));

        try {
            await updateRole(currentServer.id, roleId, { [field]: value });
        } catch (error) {
            setRoles(roles); // Revert on error
            alert("역할 업데이트에 실패했습니다.");
        }
    };

    const handleDeleteRole = async (roleId) => {
        if (window.confirm(`'${roles.find(r=>r.id === roleId).name}' 역할을 정말 삭제하시겠습니까?`)) {
            await deleteRole(currentServer.id, roleId);
            if (selectedRoleId === roleId) {
                setSelectedRoleId(roles[0]?.id || null);
            }
        }
    };

    if (!selectedRole) {
        return <div><h3>역할</h3><p>{isLoading ? "로딩 중..." : "관리할 역할이 없습니다."}</p></div>;
    }

    const allPermissions = [
        '서버 관리', '역할 관리', '채널 관리', '멤버 추방', '멤버 차단', '메시지 관리', '초대 코드 생성'
    ];

    return (
        <div className="settings-two-column-layout">
            <div className="settings-left-column">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingRight: '10px' }}>
                    <h4>역할</h4>
                    <button className="role-action-button" onClick={handleCreateRole}>+</button>
                </div>
                <div className="role-list">
                    {roles.map(role => (
                        <div
                            key={role.id}
                            className={`role-list-item ${selectedRoleId === role.id ? 'active' : ''}`}
                            onClick={() => setSelectedRoleId(role.id)}
                        >
                            <span className="role-color-dot" style={{ backgroundColor: role.color }}></span>
                            {role.name}
                        </div>
                    ))}
                </div>
            </div>
            <div className="settings-right-column">
                <h4>'{selectedRole?.name}' 역할 수정하기</h4>
                <div className="settings-input-group">
                    <label>역할 이름</label>
                    <input
                        type="text"
                        className="settings-input"
                        value={selectedRole?.name || ''}
                        onChange={(e) => handleRoleChange(selectedRole?.id, 'name', e.target.value)}
                    />
                </div>
                <div className="settings-input-group">
                    <label>역할 색상</label>
                    <div className="role-color-picker">
                        <input
                            type="color"
                            value={selectedRole?.color || '#000000'}
                            className="role-color-input"
                            onChange={(e) => handleRoleChange(selectedRole?.id, 'color', e.target.value)}
                        />
                        <span style={{ textTransform: 'uppercase' }}>{selectedRole?.color}</span>
                    </div>
                </div>
                <div className="context-menu-divider"></div>
                <h5>권한</h5>
                 <div className="permissions-grid">
                    {allPermissions.map(perm => (
                        <div key={perm} className="permission-toggle">
                            <label>{perm}</label>
                            <label className="switch">
                                <input
                                    type="checkbox"
                                    checked={selectedRole?.permissions.includes(perm)}
                                    onChange={(e) => {
                                        const newPermissions = e.target.checked ? [...selectedRole?.permissions, perm] : selectedRole?.permissions.filter(p => p !== perm);
                                        handleRoleChange(selectedRole?.id, 'permissions', newPermissions);
                                    }}
                                />
                                <span className="slider round"></span>
                            </label>
                        </div>
                    ))}
                </div>
                <div className="context-menu-divider" style={{ marginTop: '20px' }}></div>
                <button className="modal-button danger" onClick={() => handleDeleteRole(selectedRole?.id)}>역할 삭제</button>
            </div>
        </div>
    );
};

// 3. 멤버 관리 탭
const MemberSettings = () => {
    const { members, roles } = useDiscord();
    const [searchTerm, setSearchTerm] = useState('');
    const [contextMenu, setContextMenu] = useState(null);
    
    const filteredMembers = useMemo(() =>
        members.filter(member =>
            member.username.toLowerCase().includes(searchTerm.toLowerCase())
        ), [members, searchTerm]);

    return (
        <div>
            <h3>멤버 ({members.length})</h3>
            <div className="settings-input-group">
                <input
                    type="text"
                    placeholder="멤버 검색하기"
                    className="settings-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="member-list-settings">
                {filteredMembers.map(member => (
                    <div key={member.id} className="member-list-item-settings" onContextMenu={(e) => { e.preventDefault(); setContextMenu({ memberId: member.id, x: e.clientX, y: e.clientY }); }}>
                        <div>
                            <span style={{ fontWeight: 'bold' }}>{member.username}</span>
                             <div className="member-roles-display">
                                {roles.slice(0,2).map(r => <span key={r.id} className="member-role-badge" style={{borderColor: r.color}}>{r.name}</span>)}
                            </div>
                        </div>
                        <button className="member-action-button" onClick={(e) => setContextMenu({ memberId: member.id, x: e.clientX, y: e.clientY })}>...</button>
                    </div>
                ))}
            </div>
            {contextMenu && (
                <div className="context-menu-wrapper" style={{ top: contextMenu.y, left: contextMenu.x }} onMouseLeave={() => setContextMenu(null)}>
                    <div className="context-menu-item">역할 관리</div>
                    <div className="context-menu-divider"></div>
                    <div className="context-menu-item red-text" onClick={() => alert(`${contextMenu.memberId} 추방 (API 연동 필요)`)}>서버에서 추방</div>
                    <div className="context-menu-item red-text" onClick={() => alert(`${contextMenu.memberId} 차단 (API 연동 필요)`)}>차단하기</div>
                </div>
            )}
        </div>
    );
};

// 4. 초대 관리 탭
const InviteSettings = () => {
    const [invites, setInvites] = useState([]);

    const createInvite = () => {
        const newInvite = {
            code: Math.random().toString(36).substring(2, 8),
            uses: 0,
            max_uses: "∞",
            expires_at: "만료되지 않음"
        };
        // TODO: API POST /api/servers/{serverId}/invites
        setInvites(prev => [...prev, newInvite]);
    };

    const revokeInvite = (code) => {
        // TODO: API DELETE /api/invites/{code}
        setInvites(prev => prev.filter(inv => inv.code !== code));
    };

    return (
        <div>
            <h3>초대</h3>
            <p className="settings-description">활성 초대 링크 목록입니다. 새 링크를 만들거나 기존 링크를 삭제할 수 있습니다.</p>
            <button className="modal-button primary" style={{ marginBottom: '20px' }} onClick={createInvite}>새 초대 링크 만들기</button>
            {invites.map(invite => (
                <div key={invite.code} className="invite-list-item">
                    <div>
                        <span className="invite-code">{invite.code}</span>
                        <span className="invite-details">사용 횟수: {invite.uses} / {invite.max_uses}</span>
                    </div>
                    <button className="modal-button danger small" onClick={() => revokeInvite(invite.code)}>삭제</button>
                </div>
            ))}
            {invites.length === 0 && <p className="settings-description">활성 초대 링크가 없습니다.</p>}
        </div>
    );
};

// 5. 이모지 관리 탭
const EmojiSettings = () => {
    const [emojis, setEmojis] = useState([]);

    const handleUploadEmoji = () => {
        // TODO: 파일 선택 및 업로드 로직
        alert("이모지 업로드 기능 (API 연동 필요)");
    };

    const handleDeleteEmoji = (emojiId) => {
        // TODO: API DELETE /api/emojis/{emojiId}
        setEmojis(prev => prev.filter(e => e.id !== emojiId));
    };

    return (
        <div>
            <h3>이모지</h3>
            <p className="settings-description">서버에서 사용할 커스텀 이모지를 업로드하고 관리합니다.</p>
            <button className="modal-button primary" onClick={handleUploadEmoji}>이모지 업로드</button>
            <div className="emoji-list-settings">
                {emojis.map(emoji => (
                    <div key={emoji.id} className="emoji-list-item">
                        <img src={emoji.url} alt={emoji.name} />
                        <span>:{emoji.name}:</span>
                        <button className="modal-button danger small" onClick={() => handleDeleteEmoji(emoji.id)}>삭제</button>
                    </div>
                ))}
            </div> {/* 이 div가 누락된 div를 닫습니다. */}
        </div>
    );
};


// --- 나머지 탭 (UI 플레이스홀더) ---
const PermissionsSettings = () => <div><h3>접근권한 (통합)</h3><p className="settings-description">앱과 연동(통합) 설정을 관리합니다.</p></div>;
const BanSettings = () => {
    const [bannedUsers, setBannedUsers] = useState([{id: 'u4', username: 'BannedUser'}]);
    return (
        <div>
            <h3>차단</h3>
            <p className="settings-description">차단된 멤버 목록입니다. 차단을 해제할 수 있습니다.</p>
            {bannedUsers.map(user => (
                <div key={user.id} className="member-list-item-settings">
                    <span>{user.username}</span>
                    <button className="modal-button secondary small" onClick={() => alert(`${user.username} 차단 해제 (API 연동 필요)`)}>차단 해제</button>
                </div>
            ))}
        </div>
    );
};
const LogSettings = () => {
    const auditLogs = [
        { id: 1, user: 'Admin', action: '채널 생성', target: '#general', timestamp: '2023-10-25 10:00' },
        { id: 2, user: 'Moderator', action: '멤버 추방', target: 'BadUser', timestamp: '2023-10-25 10:05' },
    ];
    return (
        <div>
            <h3>감사 로그</h3>
            <p className="settings-description">서버에서 발생한 모든 활동 기록을 봅니다.</p>
            {auditLogs.map(log => (
                <div key={log.id} className="log-item">
                    <span><strong>{log.user}</strong>님이 <strong>{log.target}</strong>에 대해 <strong>'{log.action}'</strong>을(를) 수행했습니다.</span>
                    <span className="log-timestamp">{log.timestamp}</span>
                </div>
            ))}
        </div>
    );
};


// --- 메인 서버 설정 모달 컴포넌트 ---

const ServerSettingsModal = ({ currentServer, onClose }) => {
    const { deleteServer } = useDiscord();
    const [activeTab, setActiveTab] = useState('profile');

    const tabs = [
        { key: 'profile', label: '서버 프로필' },
        { key: 'roles', label: '역할' },
        { key: 'emoji', label: '이모지' },
        { key: 'members', label: '멤버' },
        { key: 'invites', label: '초대' },
        { key: 'permissions', label: '접근권한' },
        { key: 'bans', label: '차단' },
        { key: 'log', label: '감사 로그' },
    ];

    const renderActiveTab = () => {
        switch (activeTab) {
            case 'profile': return <ProfileSettings server={currentServer} onClose={onClose} />;
            case 'roles': return <RoleSettings />;
            case 'emoji': return <EmojiSettings />;
            case 'members': return <MemberSettings />;
            case 'invites': return <InviteSettings />;
            case 'permissions': return <PermissionsSettings />;
            case 'bans': return <BanSettings />;
            case 'log': return <LogSettings />;
            default: return <ProfileSettings server={currentServer} onClose={onClose} />;
        }
    };
    
    const handleDeleteServer = () => {
        const confirmName = prompt(`서버를 삭제하려면 서버 이름(${currentServer.name})을(를) 입력하세요.`);
        if (confirmName === currentServer.name) {
            // TODO: API DELETE /api/servers/{serverId}
            deleteServer(currentServer.id);
            onClose();
        } else if (confirmName !== null) { alert("서버 이름이 일치하지 않습니다."); }
    };

    return (
        <div className="discord-modal-overlay" onClick={onClose}>
            <div
                className="discord-modal-content settings-modal-container"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="settings-sidebar">
                    <h4 style={{
                        color: '#b9bbbe',
                        textTransform: 'uppercase',
                        marginBottom: '10px',
                        padding: '0 12px'
                    }}>
                        {currentServer.name} - 서버 설정
                    </h4>
                    {tabs.map(tab => (
                        <div
                            key={tab.key}
                            className={`settings-tab-item ${activeTab === tab.key ? 'active' : ''}`}
                            onClick={() => setActiveTab(tab.key)}
                        >
                            {tab.label}
                        </div>
                    ))}
                    <div className="context-menu-divider" style={{ margin: '10px 0' }}></div>
                    <div
                        className="settings-tab-item red-text"
                        onClick={handleDeleteServer}
                    >
                        서버 삭제
                    </div>
                </div>

                <div className="settings-content">
                    {renderActiveTab()}
                </div>

                <div
                    className="settings-close-button"
                    onClick={onClose}
                    title="닫기"
                >
                    ✕
                </div>
            </div>
        </div>
    );
};

export default ServerSettingsModal;