import React, { useContext, useState, useEffect } from 'react';
import { DataContext } from '../contexts/DataContext';
import { ChangeNameModal, ChangeEmailModal, ChangePhoneModal, KycModal } from '../components/Modals';
import { getKycStatus, getKycBadgeClass, isKycApproved } from '../kycUtils';
import { selectPresetAvatar } from '../../api';
import { AVATAR_PRESETS, AvatarSvg, AvatarDisplay } from '../avatarPresets';

const Profile = () => {
    const { userSettingsState, currentUser, updateCurrentUser, refreshSession } = useContext(DataContext);
    useEffect(() => {
        if (refreshSession && !currentUser?.impersonated) refreshSession();
    }, [refreshSession, currentUser?.impersonated]);

    const [activeModal, setActiveModal] = useState(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [saving, setSaving] = useState(null);
    const [avatarError, setAvatarError] = useState('');

    const { name, email } = userSettingsState;
    const phone = currentUser?.phone || '';
    const avatarUrl = currentUser?.avatarUrl || null;

    const kycStatus = getKycStatus(currentUser);
    const kycBadgeClass = getKycBadgeClass(kycStatus);

    const getInitials = (n) => {
        if (!n) return '?';
        return n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    };

    const handleSelectPreset = async (presetId) => {
        if (saving) return;
        setAvatarError('');
        setSaving(presetId === '' ? '__initials__' : presetId);
        try {
            await selectPresetAvatar(presetId);
            updateCurrentUser({ avatarUrl: presetId || null });
            setPickerOpen(false);
        } catch (err) {
            setAvatarError(err?.message || 'Failed to save avatar. Please try again.');
        } finally {
            setSaving(null);
        }
    };

    return (
        <div id="profile-page" className="page-content active">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="table-container p-6 lg:col-span-full">
                    <div className="text-center mb-6">
                        <div className="relative w-32 h-32 mx-auto mb-4">
                            <div className="w-full h-full bg-gray-800 rounded-full flex items-center justify-center overflow-hidden">
                                <AvatarDisplay avatarUrl={avatarUrl} name={name} size={128}/>
                            </div>
                        </div>

                        {!pickerOpen ? (
                            <button
                                onClick={() => { setAvatarError(''); setPickerOpen(true); }}
                                className="btn-action btn-secondary"
                                style={{ padding: '6px 16px', fontSize: '0.8125rem', borderRadius: '8px', marginBottom: 8 }}
                            >
                                <i className="fas fa-palette" style={{ marginRight: 6 }}></i>Change Avatar
                            </button>
                        ) : (
                            <div style={{ marginBottom: 12 }}>
                                <p style={{ fontSize: '0.8125rem', color: '#9CA3AF', marginBottom: 10 }}>
                                    Pick an avatar
                                </p>

                                {/* Use Initials option */}
                                <button
                                    onClick={() => handleSelectPreset('')}
                                    disabled={!!saving}
                                    title="Use initials"
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 10,
                                        width: '100%',
                                        maxWidth: 280,
                                        margin: '0 auto 10px',
                                        background: 'none',
                                        border: '2px solid',
                                        borderColor: !avatarUrl ? '#F0B90B' : '#374151',
                                        borderRadius: 10,
                                        padding: '8px 12px',
                                        cursor: saving ? 'wait' : 'pointer',
                                        transition: 'border-color 0.15s',
                                    }}
                                >
                                    <div style={{
                                        width: 40, height: 40, borderRadius: '50%',
                                        background: '#374151',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: 14, fontWeight: 700, color: '#fff',
                                        flexShrink: 0,
                                        border: '2px solid #4B5563',
                                    }}>
                                        {getInitials(name)}
                                    </div>
                                    <div style={{ textAlign: 'left', flex: 1 }}>
                                        <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#E5E7EB' }}>
                                            Use Initials
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
                                            Show your name initials
                                        </div>
                                    </div>
                                    {saving === '__initials__' ? (
                                        <i className="fas fa-spinner fa-spin" style={{ color: '#F0B90B', fontSize: 15 }}/>
                                    ) : !avatarUrl ? (
                                        <i className="fas fa-check-circle" style={{ color: '#F0B90B', fontSize: 15 }}/>
                                    ) : null}
                                </button>

                                <div style={{ borderTop: '1px solid #374151', maxWidth: 280, margin: '0 auto 10px' }}/>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(4, 1fr)',
                                    gap: 10,
                                    maxWidth: 280,
                                    margin: '0 auto 12px',
                                }}>
                                    {AVATAR_PRESETS.map(preset => {
                                        const isSelected = avatarUrl === preset.id;
                                        const isSaving = saving === preset.id;
                                        return (
                                            <button
                                                key={preset.id}
                                                onClick={() => handleSelectPreset(preset.id)}
                                                disabled={!!saving}
                                                title={preset.label}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    padding: 3,
                                                    cursor: saving ? 'wait' : 'pointer',
                                                    borderRadius: '50%',
                                                    outline: isSelected ? '3px solid #F0B90B' : '3px solid transparent',
                                                    outlineOffset: 2,
                                                    position: 'relative',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    transition: 'outline-color 0.15s',
                                                }}
                                            >
                                                <AvatarSvg presetId={preset.id} size={52}/>
                                                {isSaving && (
                                                    <div style={{
                                                        position: 'absolute', inset: 3,
                                                        borderRadius: '50%',
                                                        background: 'rgba(0,0,0,0.6)',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    }}>
                                                        <i className="fas fa-spinner fa-spin" style={{ color: '#F0B90B', fontSize: 14 }}/>
                                                    </div>
                                                )}
                                                {isSelected && !isSaving && (
                                                    <div style={{
                                                        position: 'absolute', bottom: 2, right: 2,
                                                        width: 16, height: 16, borderRadius: '50%',
                                                        background: '#F0B90B',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                                                    }}>
                                                        <i className="fas fa-check" style={{ fontSize: 8, color: '#1E2026' }}/>
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                                {avatarError && (
                                    <div style={{ color: '#F6465D', fontSize: 12, marginBottom: 8 }}>
                                        <i className="fas fa-exclamation-circle" style={{ marginRight: 4 }}></i>{avatarError}
                                    </div>
                                )}
                                <button
                                    onClick={() => { setPickerOpen(false); setAvatarError(''); }}
                                    style={{
                                        fontSize: '0.8125rem', color: '#9CA3AF',
                                        background: 'none', border: 'none', cursor: 'pointer',
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        )}

                        <h2 className="text-xl font-bold mb-1" id="profile-full-name">{name || '—'}</h2>
                    </div>

                    <div className="space-y-4">
                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">Full Name</div>
                                    <div className="font-semibold" id="profile-display-name">{name || '—'}</div>
                                </div>
                                <button
                                    className="btn-action btn-secondary ml-auto"
                                    id="change-name-btn"
                                    style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
                                    onClick={() => setActiveModal('change-name-modal')}
                                >
                                    Change
                                </button>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">Email Address</div>
                                    <div className="font-semibold" id="profile-display-email">{email || '—'}</div>
                                </div>
                                <button
                                    className="btn-action btn-secondary ml-auto"
                                    id="change-email-btn"
                                    style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
                                    onClick={() => setActiveModal('change-email-modal')}
                                >
                                    Change
                                </button>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">Phone Number</div>
                                    <div className="font-semibold" id="profile-display-phone">{phone || '—'}</div>
                                </div>
                                <button
                                    className="btn-action btn-secondary ml-auto"
                                    id="change-phone-btn"
                                    style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
                                    onClick={() => setActiveModal('change-phone-modal')}
                                >
                                    {phone ? 'Change' : 'Add'}
                                </button>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-text-secondary">KYC Status</div>
                                    <div className={`status-badge ${kycBadgeClass} inline-block mt-1`}>{kycStatus}</div>
                                </div>
                                <button
                                    id="start-kyc-btn"
                                    className="btn-action ml-auto"
                                    style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
                                    onClick={() => setActiveModal('kyc-modal')}
                                >
                                    {isKycApproved(kycStatus) ? 'View' : 'Submit KYC'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ChangeNameModal activeModal={activeModal} setActiveModal={setActiveModal} />
            <ChangeEmailModal activeModal={activeModal} setActiveModal={setActiveModal} />
            <ChangePhoneModal activeModal={activeModal} setActiveModal={setActiveModal} />
            <KycModal activeModal={activeModal} setActiveModal={setActiveModal} />
        </div>
    );
};

export default Profile;
