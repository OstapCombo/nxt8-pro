import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLang } from '../../context/LangContext';
import { API } from './constants';

const ROLE_COLORS = { boss: '#FF6B00', manager: '#2B7FFF', employee: '#22D3A5' };
const ROLE_LABELS = { boss: 'BOSS', manager: 'MANAGER', employee: 'EMPLOYEE' };

export function TeamTab({ user }) {
  const { t } = useLang();
  const [company, setCompany] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const token = localStorage.getItem('nxt_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  const isBoss = user?.role === 'boss';
  const isManager = user?.role === 'manager';

  useEffect(() => {
    const load = async () => {
      if (!user || !token) { setLoading(false); return; }
      try {
        const { data: compData } = await axios.get(`${API}/company`, { headers, withCredentials: true });
        setCompany(compData.company);
        if (compData.company && (isBoss || isManager)) {
          const { data: membersData } = await axios.get(`${API}/company/members`, { headers, withCredentials: true });
          setMembers(membersData);
        }
      } catch (err) {
        console.error('Team load error:', err);
      }
      setLoading(false);
    };
    load();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const copyInviteCode = () => {
    if (company?.invite_code) {
      navigator.clipboard.writeText(company.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const changeRole = async (email, newRole) => {
    try {
      await axios.put(`${API}/company/members/${email}/role`, { role: newRole }, { headers, withCredentials: true });
      setMembers(prev => prev.map(m => m.email === email ? { ...m, role: newRole } : m));
      setEditingMember(null);
    } catch (err) {
      console.error('Role change error:', err);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 16, textAlign: 'center' }}>
        <span className="pulse-glow" style={{ fontSize: 11, color: 'var(--t2)', fontFamily: "'JetBrains Mono',monospace" }}>{t('loading_team')}</span>
      </div>
    );
  }

  if (!user || !token) {
    return (
      <div style={{ padding: 16, textAlign: 'center' }}>
        <div className="nxt-card" style={{ margin: 0, padding: 24 }}>
          <div style={{ fontSize: 11, color: 'var(--t2)', fontFamily: "'JetBrains Mono',monospace" }}>{t('sign_in_team')}</div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div style={{ padding: 16 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>// TEAM</div>
        <div className="nxt-card" style={{ margin: 0, padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--t2)', fontFamily: "'JetBrains Mono',monospace", marginBottom: 8 }}>
            {t('no_company')}
          </div>
        </div>
      </div>
    );
  }

  const bosses = members.filter(m => m.role === 'boss');
  const managers = members.filter(m => m.role === 'manager');
  const employees = members.filter(m => m.role === 'employee');

  return (
    <div style={{ padding: 12 }}>
      <div className="card-title" style={{ marginBottom: 12 }}>{t('team_title', { company: company.name })}</div>

      {/* Company Info Card */}
      <div className="nxt-card" style={{ margin: '0 0 10px 0' }}>
        <div className="term-bar">
          <div className="ttitle">{t('company_nxt')}</div>
          <div className="tmeta">{members.length} {t('members')}</div>
        </div>
        <div style={{ padding: '10px 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--t1)', fontFamily: "'JetBrains Mono',monospace" }}>{company.name}</div>
              <div style={{ fontSize: 9, color: 'var(--t2)', fontFamily: "'JetBrains Mono',monospace", marginTop: 2 }}>
                {company.template?.name || company.business_type}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 8, color: 'var(--t3)', fontFamily: "'JetBrains Mono',monospace", marginBottom: 2 }}>{t('invite_code')}</div>
              <div
                data-testid="invite-code-display"
                onClick={copyInviteCode}
                style={{
                  fontSize: 12, fontWeight: 700, color: copied ? 'var(--green)' : 'var(--orange)',
                  fontFamily: "'JetBrains Mono',monospace", cursor: 'pointer',
                  padding: '2px 8px', borderRadius: 4,
                  background: copied ? 'rgba(34,211,165,0.1)' : 'rgba(255,107,0,0.1)',
                  border: `0.5px solid ${copied ? 'rgba(34,211,165,0.3)' : 'rgba(255,107,0,0.3)'}`,
                  transition: 'all 0.2s',
                }}
              >
                {copied ? t('copied') : company.invite_code}
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div style={{ display: 'flex', gap: 0, borderTop: '0.5px solid rgba(43,127,255,0.08)', marginTop: 4 }}>
            {[
              { label: t('boss'), val: bosses.length, color: ROLE_COLORS.boss },
              { label: t('managers_label'), val: managers.length, color: ROLE_COLORS.manager },
              { label: t('employees_label'), val: employees.length, color: ROLE_COLORS.employee },
            ].map((s, i) => (
              <div key={i} style={{
                flex: 1, textAlign: 'center', padding: '8px 0',
                borderLeft: i > 0 ? '0.5px solid rgba(43,127,255,0.06)' : 'none'
              }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: s.color, fontFamily: "'JetBrains Mono',monospace" }}>{s.val}</div>
                <div style={{ fontSize: 8, color: 'var(--t3)', fontFamily: "'JetBrains Mono',monospace", marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Members List */}
      {(isBoss || isManager) && (
        <div className="nxt-card card-blue" style={{ margin: 0 }}>
          <div className="chart-header">
            <div className="card-title">{t('members_title')}</div>
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {members.map((m, i) => (
              <div key={i} data-testid={`team-member-${i}`}
                className="nxt-notif"
                style={{ borderBottom: '0.5px solid rgba(43,127,255,0.05)' }}
              >
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, fontWeight: 700,
                  background: `${ROLE_COLORS[m.role] || '#555'}20`,
                  border: `1.5px solid ${ROLE_COLORS[m.role] || '#555'}`,
                  color: ROLE_COLORS[m.role] || '#555',
                  fontFamily: "'JetBrains Mono',monospace",
                  flexShrink: 0,
                }}>
                  {(m.full_name || m.email)[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="ni-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.full_name || m.email}
                  </div>
                  <div className="ni-sub">{m.email}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  {editingMember === m.email ? (
                    <div style={{ display: 'flex', gap: 4 }}>
                      {['manager', 'employee'].map(r => (
                        <button
                          key={r}
                          data-testid={`role-btn-${r}`}
                          onClick={() => changeRole(m.email, r)}
                          style={{
                            fontSize: 8, padding: '2px 6px', borderRadius: 4, cursor: 'pointer',
                            fontFamily: "'JetBrains Mono',monospace", fontWeight: 600,
                            background: m.role === r ? `${ROLE_COLORS[r]}20` : 'transparent',
                            border: `0.5px solid ${ROLE_COLORS[r]}`,
                            color: ROLE_COLORS[r],
                          }}
                        >
                          {r.toUpperCase()}
                        </button>
                      ))}
                      <button
                        onClick={() => setEditingMember(null)}
                        style={{ fontSize: 8, padding: '2px 6px', borderRadius: 4, cursor: 'pointer', background: 'transparent', border: '0.5px solid var(--t3)', color: 'var(--t3)', fontFamily: "'JetBrains Mono',monospace" }}
                      >
                        X
                      </button>
                    </div>
                  ) : (
                    <>
                      <span style={{
                        fontSize: 8, fontWeight: 700, letterSpacing: 0.5,
                        padding: '2px 6px', borderRadius: 4,
                        background: `${ROLE_COLORS[m.role] || '#555'}15`,
                        border: `0.5px solid ${ROLE_COLORS[m.role] || '#555'}40`,
                        color: ROLE_COLORS[m.role] || '#555',
                        fontFamily: "'JetBrains Mono',monospace",
                      }}>
                        {ROLE_LABELS[m.role] || 'USER'}
                      </span>
                      {isBoss && m.email !== user.email && (
                        <button
                          data-testid={`edit-role-${i}`}
                          onClick={() => setEditingMember(m.email)}
                          style={{
                            fontSize: 9, background: 'none', border: 'none', color: 'var(--t3)',
                            cursor: 'pointer', padding: 2, fontFamily: "'JetBrains Mono',monospace",
                          }}
                        >
                          &#9998;
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Employee view */}
      {!isBoss && !isManager && (
        <div className="nxt-card" style={{ margin: 0, padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--t2)', fontFamily: "'JetBrains Mono',monospace" }}>
            {t('team_member_of', { company: company.name })}
          </div>
          <div style={{ fontSize: 9, color: 'var(--t3)', fontFamily: "'JetBrains Mono',monospace", marginTop: 4 }}>
            {t('contact_manager')}
          </div>
        </div>
      )}
    </div>
  );
}
