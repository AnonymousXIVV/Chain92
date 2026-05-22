import React, { useState, useEffect, useCallback } from 'react';
import { listDepositRequests, approveDepositRequest, rejectDepositRequest } from '../../adminApi';

const REJECTION_REASONS = {
  'Blockchain / Network': [
    { code: 'TX_NOT_FOUND',          label: 'Transaction not found on-chain',
      message: 'We were unable to locate the transaction hash you submitted on the blockchain. Please verify the transaction ID and resubmit.' },
    { code: 'WRONG_NETWORK',         label: 'Incorrect network selected',
      message: 'The deposit appears to have been sent on a different network than indicated. Please resubmit with the correct network details.' },
    { code: 'UNCONFIRMED_TX',        label: 'Insufficient confirmations',
      message: 'Your transaction has not yet reached the required number of blockchain confirmations. Please wait and resubmit once fully confirmed.' },
    { code: 'WRONG_ADDRESS',         label: 'Sent to incorrect address',
      message: 'The funds appear to have been directed to an address not associated with your account. Please contact support with proof of transfer.' },
    { code: 'MEMO_MISSING',          label: 'Missing memo / destination tag',
      message: 'This network requires a memo or destination tag to attribute funds to your account. Please resubmit including the required memo.' },
    { code: 'AMOUNT_MISMATCH',       label: 'Amount does not match transaction',
      message: 'The amount declared in your deposit request does not match the on-chain transaction amount. Please resubmit with accurate figures.' },
  ],
  'Verification / Documentation': [
    { code: 'RECEIPT_REQUIRED',      label: 'Proof of transfer required',
      message: 'Please upload a clear screenshot or PDF of your transfer receipt showing the transaction hash, amount, and date before we can process this deposit.' },
    { code: 'IDENTITY_UNVERIFIED',   label: 'Sender identity unverified',
      message: 'We cannot verify that the sending wallet or account belongs to you. Please provide documentation linking the source address to your identity.' },
    { code: 'THIRD_PARTY_SENDER',    label: 'Third-party sender not permitted',
      message: 'Deposits from wallets or accounts not registered in your name cannot be accepted per our compliance policy. Please send only from verified personal addresses.' },
    { code: 'SOURCE_OF_FUNDS',       label: 'Source of funds documentation required',
      message: 'For deposits of this size, we are required to verify the source of funds. Please contact our compliance team with supporting documentation.' },
    { code: 'DUPLICATE_SUBMISSION',  label: 'Duplicate deposit request',
      message: 'This transaction hash has already been submitted and processed. Please do not submit the same transaction more than once.' },
  ],
  'Compliance / Regulatory': [
    { code: 'AML_HOLD',              label: 'AML review hold',
      message: 'This deposit requires additional anti-money laundering review. Our compliance team will contact you within 1–2 business days with next steps.' },
    { code: 'KYC_REQUIRED',          label: 'Identity verification required',
      message: 'Your account must complete identity verification (KYC) before deposits can be credited. Please complete your verification in account settings.' },
    { code: 'KYC_TIER_UPGRADE',      label: 'Upgraded KYC tier required',
      message: 'Deposits of this amount require an enhanced verification level. Please contact support to initiate the tier upgrade process.' },
    { code: 'SANCTIONS_MATCH',       label: 'Sanctions screening hold',
      message: 'This deposit has been flagged during our automated sanctions screening process. Our compliance team will contact you with required next steps.' },
    { code: 'PEP_REVIEW',            label: 'Enhanced due diligence required',
      message: 'Your account profile requires enhanced due diligence review for this deposit. Our compliance team will reach out within 2 business days.' },
    { code: 'RESTRICTED_REGION',     label: 'Geographic restriction',
      message: 'Deposits originating from your region are currently subject to a temporary restriction. Please contact support for further guidance.' },
  ],
  'Amount / Limits': [
    { code: 'BELOW_MINIMUM',         label: 'Below minimum deposit threshold',
      message: 'The deposited amount is below the minimum required to credit your account. Please review our deposit minimums and send the shortfall, or contact support.' },
    { code: 'DAILY_LIMIT_EXCEEDED',  label: 'Daily deposit limit exceeded',
      message: 'This deposit would exceed your daily deposit limit. Please contact support to request a limit increase, or split into smaller deposits.' },
    { code: 'ACCOUNT_CAP_REACHED',   label: 'Account funding cap reached',
      message: 'Your account has reached its maximum funding cap for the current period. Please contact your account manager to discuss increasing your cap.' },
    { code: 'FEE_DEDUCTED_SHORTFALL', label: 'Net amount below minimum after fees',
      message: 'After network fees were deducted from your transfer, the net amount received is below the minimum creditable threshold. Please top up the difference.' },
  ],
  'Security': [
    { code: 'SUSPICIOUS_ACTIVITY',   label: 'Suspicious activity detected',
      message: 'This deposit has been flagged by our security system due to unusual activity patterns. Please contact our security team to verify your identity before it can be processed.' },
    { code: 'HIGH_RISK_WALLET',      label: 'High-risk source wallet',
      message: 'The sending wallet has been associated with high-risk activity in our screening system. This deposit cannot be processed. Please contact compliance.' },
    { code: 'FRAUD_FLAG',            label: 'Fraud prevention hold',
      message: 'Our fraud prevention system has placed a hold on this deposit. For your protection, please contact our security team to complete verification.' },
    { code: 'ACCOUNT_REVIEW',        label: 'Account security review',
      message: 'Your account is currently under a security review. All incoming deposits are temporarily held pending completion of the review.' },
  ],
  'Technical': [
    { code: 'PROCESSING_ERROR',      label: 'Temporary processing error',
      message: 'A temporary error occurred while processing your deposit request. Please resubmit in a few minutes. If the issue persists, contact support.' },
    { code: 'NETWORK_CONGESTION',    label: 'Network congestion delay',
      message: 'High traffic on the blockchain network is causing processing delays. Your transaction will be reviewed as soon as confirmations are received.' },
    { code: 'MAINTENANCE',           label: 'Scheduled maintenance window',
      message: 'Our deposit processing system is currently undergoing scheduled maintenance. Please resubmit your request after the maintenance window ends.' },
    { code: 'UNSUPPORTED_ASSET',     label: 'Asset not currently supported',
      message: 'The asset you attempted to deposit is not currently supported on our platform. Please contact support for a list of supported assets.' },
  ],
};

const APPROVAL_MESSAGES = {
  'Standard Confirmations': [
    { code: 'STD_CREDITED',           label: 'Funds credited to wallet',
      message: 'Your deposit has been verified and the funds have been credited to your wallet. Your balance has been updated accordingly.' },
    { code: 'STD_VERIFIED_CREDITED',  label: 'Transaction verified and credited',
      message: 'We have successfully verified your transaction on the blockchain. The confirmed amount has been credited to your account balance.' },
    { code: 'STD_RECEIVED_CREDITED',  label: 'Deposit received and processed',
      message: 'Your deposit has been received, verified, and fully processed. The funds are now available in your account for trading and withdrawals.' },
  ],
  'Compliance Cleared': [
    { code: 'COMP_AML_CLEARED',       label: 'AML review completed — credited',
      message: 'Your deposit has completed our anti-money laundering review. The funds have been cleared and credited to your account.' },
    { code: 'COMP_KYC_CLEARED',       label: 'Identity verification cleared — credited',
      message: 'Your identity verification is complete. Your pending deposit has been released and the balance credited to your wallet.' },
    { code: 'COMP_ENHANCED_CLEARED',  label: 'Enhanced due diligence cleared',
      message: 'Your account has successfully passed our enhanced due diligence process. Your deposit has been approved and credited in full.' },
  ],
  'Partial / Adjusted': [
    { code: 'PARTIAL_FEE_DEDUCTED',   label: 'Credited after network fee deduction',
      message: 'Your deposit has been processed. Please note that a small network fee has been deducted from the received amount. The net balance has been credited to your account.' },
    { code: 'PARTIAL_HOLDING_PERIOD', label: 'Credited — short holding period applied',
      message: 'Your deposit has been credited. In accordance with our terms, a brief holding period applies to this transaction before funds are available for withdrawal.' },
    { code: 'PARTIAL_TIER_LIMIT',     label: 'Partial credit — tier limit applied',
      message: 'A partial credit has been applied up to your current account tier limit. Please contact your account manager to upgrade your tier for full access.' },
  ],
  'VIP / Expedited': [
    { code: 'VIP_PRIORITY',           label: 'Priority-processed — VIP account',
      message: 'As a valued client, your deposit has been priority-processed and credited to your account. Thank you for your continued trust in our platform.' },
    { code: 'VIP_DEDICATED',          label: 'Processed by dedicated account team',
      message: 'Your dedicated account management team has reviewed and processed your deposit. The funds are now fully available in your account.' },
    { code: 'EXPEDITED_MANUAL',       label: 'Manually expedited — credited',
      message: 'Your deposit has been manually reviewed and expedited by our operations team. The full amount has been credited to your account.' },
  ],
};

const REJECTION_CATEGORIES  = Object.keys(REJECTION_REASONS);
const APPROVAL_CATEGORIES   = Object.keys(APPROVAL_MESSAGES);

const STATUS_COLORS = {
  Pending:  { bg: 'rgba(240,185,11,0.12)',  color: '#F0B90B',  border: 'rgba(240,185,11,0.3)'  },
  Approved: { bg: 'rgba(14,203,129,0.1)',   color: '#0ECB81',  border: 'rgba(14,203,129,0.3)'  },
  Rejected: { bg: 'rgba(246,70,93,0.1)',    color: '#F6465D',  border: 'rgba(246,70,93,0.3)'   },
  Cancelled:{ bg: 'rgba(132,142,156,0.12)', color: '#848E9C',  border: 'rgba(132,142,156,0.3)' },
};

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || STATUS_COLORS.Cancelled;
  return (
    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 20,
      background: s.bg, color: s.color, border: `1px solid ${s.border}`, letterSpacing: 0.4 }}>
      {status}
    </span>
  );
}

function fmtAmt(n, asset) {
  const v = parseFloat(n || 0);
  const decimals = asset === 'BTC' ? 8 : asset === 'ETH' ? 6 : 2;
  return v.toFixed(decimals).replace(/\.?0+$/, '') + ' ' + (asset || '');
}

function timeAgo(iso) {
  if (!iso) return '—';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function ReasonPicker({ catalog, categories, onSelect, selectedCode, accentColor = '#F0B90B' }) {
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  return (
    <div style={{ border: '1px solid #2B3139', borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ display: 'flex', background: '#0B0E11', overflowX: 'auto', borderBottom: '1px solid #2B3139' }}>
        {categories.map(cat => (
          <button key={cat} onClick={() => setActiveCategory(cat)}
            style={{ padding: '8px 14px', background: activeCategory === cat ? '#1E2329' : 'transparent',
              border: 'none', borderBottom: activeCategory === cat ? `2px solid ${accentColor}` : '2px solid transparent',
              color: activeCategory === cat ? accentColor : '#848E9C', cursor: 'pointer',
              fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', letterSpacing: 0.3 }}>
            {cat}
          </button>
        ))}
      </div>
      <div style={{ maxHeight: 190, overflowY: 'auto', background: '#161A1E' }}>
        {catalog[activeCategory].map(r => (
          <div key={r.code} onClick={() => onSelect(r)}
            style={{ padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid #1E2329',
              background: selectedCode === r.code ? `rgba(${accentColor === '#0ECB81' ? '14,203,129' : '240,185,11'},0.08)` : 'transparent',
              borderLeft: selectedCode === r.code ? `3px solid ${accentColor}` : '3px solid transparent',
              transition: 'background 0.15s' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#EAECEF' }}>{r.label}</div>
            <div style={{ fontSize: 11, color: '#848E9C', marginTop: 2, lineHeight: 1.4 }}>
              {r.message.slice(0, 90)}…
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DepositRequests() {
  const [items, setItems]             = useState([]);
  const [total, setTotal]             = useState(0);
  const [loading, setLoading]         = useState(true);
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [offset, setOffset]           = useState(0);
  const limit = 20;

  const [actionItem, setActionItem]   = useState(null);
  const [actionNote, setActionNote]   = useState('');
  const [selectedReason, setSelectedReason] = useState(null);
  const [useCustomReason, setUseCustomReason] = useState(false);
  const [actionBusy, setActionBusy]   = useState(false);
  const [actionError, setActionError] = useState('');
  const [toast, setToast]             = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { items: rows, total: t } = await listDepositRequests({ status: statusFilter, limit, offset });
      setItems(rows);
      setTotal(t);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, offset]);

  useEffect(() => { load(); }, [load]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  const openAction = (item, mode) => {
    setActionItem({ item, mode });
    setActionNote('');
    setSelectedReason(null);
    setUseCustomReason(false);
    setActionError('');
  };

  const handleSelectReason = (r) => {
    setSelectedReason(r);
    setActionNote(r.message);
    setUseCustomReason(false);
  };

  const handleAction = async () => {
    if (!actionItem) return;
    if (actionItem.mode === 'reject' && !actionNote.trim()) {
      setActionError('Please select or enter a rejection reason.');
      return;
    }
    setActionBusy(true);
    setActionError('');
    try {
      if (actionItem.mode === 'approve') {
        await approveDepositRequest(actionItem.item.id, actionNote);
        showToast(`✅ Deposit approved — ${fmtAmt(actionItem.item.amountDisplay, actionItem.item.asset)} credited to ${actionItem.item.userName}`);
      } else {
        await rejectDepositRequest(actionItem.item.id, {
          reason: actionNote,
          code: selectedReason?.code || '',
        });
        showToast(`❌ Deposit rejected — client notified`);
      }
      setActionItem(null);
      load();
    } catch (e) {
      setActionError(e.message || 'Action failed');
    } finally {
      setActionBusy(false);
    }
  };

  const isApprove = actionItem?.mode === 'approve';

  return (
    <div style={{ padding: 24 }}>
      {toast && (
        <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, background: '#1E2329', border: '1px solid #2B3139',
          borderRadius: 10, padding: '12px 20px', color: '#EAECEF', fontSize: 14, boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
          {toast}
        </div>
      )}

      {/* Action Modal */}
      {actionItem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', zIndex: 2000,
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '48px 24px', overflowY: 'auto' }}
          onClick={() => !actionBusy && setActionItem(null)}>
          <div style={{ background: '#1E2329', border: '1px solid #2B3139', borderRadius: 12,
            width: '100%', maxWidth: 600, padding: 28 }}
            onClick={e => e.stopPropagation()}>

            {/* Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%',
                background: isApprove ? 'rgba(14,203,129,0.12)' : 'rgba(246,70,93,0.12)',
                border: `1px solid ${isApprove ? 'rgba(14,203,129,0.3)' : 'rgba(246,70,93,0.3)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className={`fas ${isApprove ? 'fa-check' : 'fa-times'}`}
                  style={{ color: isApprove ? '#0ECB81' : '#F6465D', fontSize: 14 }} />
              </div>
              <div>
                <div style={{ fontWeight: 700, color: '#EAECEF', fontSize: 16 }}>
                  {isApprove ? 'Approve Deposit' : 'Reject Deposit'}
                </div>
                <div style={{ fontSize: 12, color: '#848E9C' }}>
                  {fmtAmt(actionItem.item.amountDisplay, actionItem.item.asset)} — {actionItem.item.userName}
                </div>
              </div>
            </div>

            {/* Summary */}
            <div style={{ background: '#161A1E', border: '1px solid #2B3139', borderRadius: 8,
              padding: '12px 14px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                ['Client',  `${actionItem.item.userName} · ${actionItem.item.userEmail}`],
                ['Amount',  fmtAmt(actionItem.item.amountDisplay, actionItem.item.asset)],
                ['Address', actionItem.item.address?.slice(0, 28) + (actionItem.item.address?.length > 28 ? '…' : '')],
                actionItem.item.network ? ['Network', actionItem.item.network] : null,
              ].filter(Boolean).map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#848E9C' }}>{k}</span>
                  <span style={{ color: k === 'Amount' ? '#F0B90B' : '#EAECEF', fontWeight: k === 'Amount' ? 600 : 400,
                    fontFamily: k === 'Address' ? 'monospace' : undefined, fontSize: k === 'Address' ? 11 : undefined }}>
                    {v}
                  </span>
                </div>
              ))}
            </div>

            {/* Reason picker */}
            <div style={{ fontSize: 12, color: '#848E9C', marginBottom: 8, fontWeight: 600, letterSpacing: 0.4 }}>
              {isApprove ? 'SELECT APPROVAL MESSAGE' : 'SELECT REJECTION REASON'}
            </div>

            {!useCustomReason && (
              <div style={{ marginBottom: 12 }}>
                <ReasonPicker
                  catalog={isApprove ? APPROVAL_MESSAGES : REJECTION_REASONS}
                  categories={isApprove ? APPROVAL_CATEGORIES : REJECTION_CATEGORIES}
                  onSelect={handleSelectReason}
                  selectedCode={selectedReason?.code}
                  accentColor={isApprove ? '#0ECB81' : '#F0B90B'}
                />
              </div>
            )}

            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: '#848E9C' }}>
                <input type="checkbox" checked={useCustomReason} onChange={e => {
                  setUseCustomReason(e.target.checked);
                  if (e.target.checked) { setSelectedReason(null); setActionNote(''); }
                  else setActionNote(selectedReason?.message || '');
                }} />
                Write a custom message instead
              </label>
            </div>

            {selectedReason && !useCustomReason && (
              <div style={{ background: isApprove ? 'rgba(14,203,129,0.06)' : 'rgba(240,185,11,0.06)',
                border: `1px solid ${isApprove ? 'rgba(14,203,129,0.2)' : 'rgba(240,185,11,0.2)'}`,
                borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 12 }}>
                <div style={{ color: isApprove ? '#0ECB81' : '#F0B90B', fontWeight: 700, marginBottom: 4 }}>
                  {selectedReason.label} <span style={{ color: '#848E9C', fontWeight: 400 }}>({selectedReason.code})</span>
                </div>
                <div style={{ color: '#EAECEF', lineHeight: 1.5 }}>{selectedReason.message}</div>
              </div>
            )}

            {/* Message preview / custom textarea */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: '#848E9C', display: 'block', marginBottom: 6 }}>
                {useCustomReason
                  ? 'Custom Message (sent to client)'
                  : selectedReason
                    ? 'Message Preview (sent to client)'
                    : isApprove ? 'Internal Note (optional)' : 'Message (sent to client)'}
              </label>
              <textarea
                value={actionNote}
                onChange={e => setActionNote(e.target.value)}
                placeholder={isApprove
                  ? 'Select an approval message above, or write a custom note…'
                  : 'Select a rejection reason above, or write a custom message…'}
                readOnly={!useCustomReason && !!selectedReason}
                style={{ width: '100%', background: '#0B0E11', border: '1px solid #2B3139', borderRadius: 8,
                  color: '#EAECEF', padding: '10px 12px', fontSize: 13, resize: 'vertical',
                  minHeight: 90, outline: 'none', boxSizing: 'border-box',
                  opacity: (!useCustomReason && selectedReason) ? 0.7 : 1 }}
              />
            </div>

            {actionError && (
              <div style={{ background: 'rgba(246,70,93,0.1)', border: '1px solid rgba(246,70,93,0.3)',
                borderRadius: 8, padding: '8px 12px', color: '#F6465D', fontSize: 13, marginBottom: 12 }}>
                {actionError}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setActionItem(null)} disabled={actionBusy}
                style={{ flex: 1, padding: '10px 0', background: 'transparent', border: '1px solid #2B3139',
                  borderRadius: 8, color: '#848E9C', cursor: 'pointer', fontSize: 14 }}>
                Cancel
              </button>
              <button onClick={handleAction}
                disabled={actionBusy || (!isApprove && !actionNote.trim())}
                style={{ flex: 2, padding: '10px 0',
                  background: isApprove
                    ? 'linear-gradient(135deg, #0ECB81, #05a85e)'
                    : 'linear-gradient(135deg, #F6465D, #c43248)',
                  border: 'none', borderRadius: 8, color: '#fff',
                  cursor: actionBusy ? 'wait' : 'pointer', fontWeight: 700, fontSize: 14,
                  opacity: actionBusy ? 0.7 : 1 }}>
                {actionBusy
                  ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }} />Processing…</>
                  : isApprove ? '✓ Confirm & Credit Balance' : '✗ Reject & Notify Client'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, color: '#EAECEF', fontSize: 20 }}>📥 Deposit Requests</h2>
          <p style={{ margin: '4px 0 0', color: '#848E9C', fontSize: 13 }}>
            Review client-reported deposits and credit balances upon verification. 30+ categorized messages for both approval and rejection.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {(['Pending', 'Approved', 'Rejected', '']).map(s => (
            <button key={s} onClick={() => { setStatusFilter(s); setOffset(0); }}
              style={{ padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: statusFilter === s ? '#F0B90B' : 'transparent',
                color: statusFilter === s ? '#1A1D23' : '#848E9C',
                border: `1px solid ${statusFilter === s ? '#F0B90B' : '#2B3139'}` }}>
              {s || 'All'}
            </button>
          ))}
          <button onClick={load}
            style={{ padding: '6px 12px', borderRadius: 8, background: 'transparent',
              border: '1px solid #2B3139', color: '#848E9C', cursor: 'pointer', fontSize: 13 }}>
            <i className="fas fa-sync-alt" style={{ marginRight: 4 }} />Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: '#1E2329', border: '1px solid #2B3139', borderRadius: 12, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#848E9C' }}>
            <i className="fas fa-spinner fa-spin" style={{ fontSize: 20, marginBottom: 10, display: 'block' }} />
            Loading deposit requests…
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#848E9C' }}>
            <i className="fas fa-inbox" style={{ fontSize: 32, marginBottom: 12, display: 'block', opacity: 0.4 }} />
            <div style={{ fontWeight: 600, marginBottom: 4 }}>No deposit requests</div>
            <div style={{ fontSize: 13 }}>
              {statusFilter ? `No ${statusFilter.toLowerCase()} deposit requests found.` : 'No deposit requests yet.'}
            </div>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2B3139' }}>
                {['Client', 'Asset / Amount', 'Address', 'Network', 'Status', 'Submitted', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', color: '#848E9C',
                    fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={item.id}
                  style={{ borderBottom: i < items.length - 1 ? '1px solid #2B3139' : 'none',
                    background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600, color: '#EAECEF' }}>{item.userName}</div>
                    <div style={{ fontSize: 11, color: '#848E9C' }}>{item.userEmail}</div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 700, color: '#F0B90B', fontSize: 15 }}>
                      {fmtAmt(item.amountDisplay, item.asset)}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#848E9C',
                      background: '#0B0E11', padding: '2px 6px', borderRadius: 4 }}>
                      {item.address?.slice(0, 16)}…
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#848E9C' }}>
                    {item.network || <span style={{ opacity: 0.4 }}>—</span>}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <StatusBadge status={item.status} />
                    {item.status === 'Approved' && item.decidedByName && (
                      <div style={{ fontSize: 10, color: '#848E9C', marginTop: 3 }}>by {item.decidedByName}</div>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#848E9C', whiteSpace: 'nowrap' }}>
                    {timeAgo(item.createdAt)}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    {item.status === 'Pending' ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => openAction(item, 'approve')}
                          style={{ padding: '5px 12px', background: 'rgba(14,203,129,0.12)',
                            border: '1px solid rgba(14,203,129,0.3)', borderRadius: 6,
                            color: '#0ECB81', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}>
                          Approve
                        </button>
                        <button onClick={() => openAction(item, 'reject')}
                          style={{ padding: '5px 12px', background: 'rgba(246,70,93,0.1)',
                            border: '1px solid rgba(246,70,93,0.3)', borderRadius: 6,
                            color: '#F6465D', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}>
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: '#848E9C', fontSize: 12 }}>
                        {item.status === 'Approved' ? '✓ Processed' : '✗ Declined'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > limit && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <button onClick={() => setOffset(Math.max(0, offset - limit))} disabled={offset === 0}
            style={{ padding: '6px 16px', background: 'transparent', border: '1px solid #2B3139',
              borderRadius: 8, color: '#848E9C', cursor: offset === 0 ? 'not-allowed' : 'pointer', fontSize: 13 }}>
            ← Previous
          </button>
          <span style={{ fontSize: 13, color: '#848E9C' }}>
            {offset + 1}–{Math.min(offset + limit, total)} of {total}
          </span>
          <button onClick={() => setOffset(offset + limit)} disabled={offset + limit >= total}
            style={{ padding: '6px 16px', background: 'transparent', border: '1px solid #2B3139',
              borderRadius: 8, color: '#848E9C', cursor: offset + limit >= total ? 'not-allowed' : 'pointer', fontSize: 13 }}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
