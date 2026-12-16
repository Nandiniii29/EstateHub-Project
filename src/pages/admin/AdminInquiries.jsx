import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { formatCurrency } from '../../utils/format.js';
import {
  IconSearch,
  IconPhone,
  IconMail,
  IconClock,
  IconTrash,
  IconMessageSquare,
} from '../../components/icons.jsx';

export default function AdminInquiries() {
  const { inquiries, updateInquiryStatus, deleteInquiry } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [recipientFilter, setRecipientFilter] = useState('All');

  const stats = useMemo(() => {
    const list = inquiries || [];
    return {
      total: list.length,
      pending: list.filter((i) => i.status === 'Pending').length,
      contacted: list.filter((i) => i.status === 'Contacted').length,
      resolved: list.filter((i) => i.status === 'Resolved').length,
    };
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    return (inquiries || []).filter((inq) => {
      // Status filter
      if (statusFilter !== 'All' && inq.status !== statusFilter) return false;

      // Recipient filter
      if (recipientFilter !== 'All' && inq.recipientType !== recipientFilter) return false;

      // Text search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = inq.seekerName?.toLowerCase().includes(q);
        const matchEmail = inq.seekerEmail?.toLowerCase().includes(q);
        const matchPhone = inq.seekerPhone?.includes(q);
        const matchProp = inq.propertyTitle?.toLowerCase().includes(q);
        const matchId = inq.id?.toLowerCase().includes(q);
        return matchName || matchEmail || matchPhone || matchProp || matchId;
      }

      return true;
    });
  }, [inquiries, statusFilter, recipientFilter, search]);

  function getStatusClass(status) {
    switch (status) {
      case 'Pending':
        return 'inquiry-badge-pending';
      case 'Contacted':
        return 'inquiry-badge-contacted';
      case 'Resolved':
        return 'inquiry-badge-resolved';
      case 'Cancelled':
        return 'inquiry-badge-cancelled';
      default:
        return '';
    }
  }

  async function handleDelete(id) {
    if (window.confirm('Are you sure you want to delete this inquiry record?')) {
      const result = await deleteInquiry(id);
      if (!result.success) window.alert(result.message || 'Unable to delete inquiry.');
    }
  }

  async function handleStatusChange(id, status) {
    const result = await updateInquiryStatus(id, status);
    if (!result.success) window.alert(result.message || 'Unable to update inquiry status.');
  }

  return (
    <div className="admin-inquiries-page">
      <div className="admin-card-heading">
        <div>
          <h2>Property Inquiries</h2>
          <p>Review and manage seeker inquiries, tour requests, and communication status.</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="admin-summary-grid">
        <div className="card admin-summary-card">
          <span>Total Inquiries</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="card admin-summary-card">
          <span>Pending Response</span>
          <strong style={{ color: stats.pending > 0 ? '#b45309' : 'inherit' }}>
            {stats.pending}
          </strong>
        </div>
        <div className="card admin-summary-card">
          <span>In Contact</span>
          <strong>{stats.contacted}</strong>
        </div>
        <div className="card admin-summary-card">
          <span>Resolved</span>
          <strong style={{ color: '#15803d' }}>{stats.resolved}</strong>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="admin-inquiry-controls card">
        <div className="admin-search-box">
          <IconSearch />
          <input
            type="text"
            placeholder="Search inquiries by seeker, email, phone, or property..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => setSearch('')}
            >
              ×
            </button>
          )}
        </div>

        <div className="admin-filter-row">
          <div className="filter-group">
            <label>Status:</label>
            <div className="chip-group">
              {['All', 'Pending', 'Contacted', 'Resolved', 'Cancelled'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`chip-btn ${statusFilter === s ? 'active' : ''}`}
                  onClick={() => setStatusFilter(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label>Recipient:</label>
            <select
              value={recipientFilter}
              onChange={(e) => setRecipientFilter(e.target.value)}
              className="admin-select"
            >
              <option value="All">All Recipients</option>
              <option value="Agent">Agent Inquiries</option>
              <option value="Owner">Owner Inquiries</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inquiries Table / Cards */}
      <div className="admin-table-wrap">
        <table className="admin-table admin-inquiries-table">
          <thead>
            <tr>
              <th>Property</th>
              <th>Seeker Details</th>
              <th>Type & Date</th>
              <th>Message</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredInquiries.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px' }}>
                  <IconMessageSquare style={{ width: '32px', height: '32px', color: 'var(--gold)', margin: '0 auto 8px' }} />
                  <p style={{ margin: 0 }}>No inquiries matching your criteria.</p>
                </td>
              </tr>
            ) : (
              filteredInquiries.map((inq) => {
                const dateStr = inq.createdAt
                  ? new Date(inq.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Recent';

                return (
                  <tr key={inq.id}>
                    <td>
                      <div className="inquiry-prop-cell">
                        {inq.propertyImage && (
                          <img
                            src={inq.propertyImage}
                            alt={inq.propertyTitle}
                            className="admin-prop-thumb"
                          />
                        )}
                        <div>
                          <strong>
                            <Link to={`/property/${inq.propertyId}`} target="_blank" rel="noreferrer">
                              {inq.propertyTitle}
                            </Link>
                          </strong>
                          <span>{inq.propertyLocation}</span>
                          <b className="admin-prop-price">
                            {formatCurrency(inq.propertyPrice)}
                            {inq.propertyPurpose === 'Rent' && ' /mo'}
                          </b>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="inquiry-seeker-cell">
                        <strong>{inq.seekerName}</strong>
                        <a href={`mailto:${inq.seekerEmail}`} className="seeker-contact-link">
                          <IconMail /> {inq.seekerEmail}
                        </a>
                        <a href={`tel:${inq.seekerPhone}`} className="seeker-contact-link">
                          <IconPhone /> {inq.seekerPhone}
                        </a>
                      </div>
                    </td>

                    <td>
                      <div className="inquiry-meta-cell">
                        <span className="inquiry-type-tag">{inq.inquiryType}</span>
                        <small className="inquiry-date">
                          <IconClock /> {dateStr}
                        </small>
                        {inq.preferredDate && (
                          <span className="tour-date-badge">
                            Tour: {inq.preferredDate}
                          </span>
                        )}
                        <span className="recipient-tag">
                          To: {inq.recipientType}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="inquiry-message-cell">
                        <p title={inq.message}>{inq.message}</p>
                      </div>
                    </td>

                    <td>
                      <select
                        className={`admin-status-select ${getStatusClass(inq.status)}`}
                        value={inq.status}
                        onChange={(e) => handleStatusChange(inq.id, e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>

                    <td>
                      <div className="admin-table-actions">
                        <button
                          type="button"
                          className="action-btn delete-btn"
                          title="Delete inquiry"
                          onClick={() => handleDelete(inq.id)}
                        >
                          <IconTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
