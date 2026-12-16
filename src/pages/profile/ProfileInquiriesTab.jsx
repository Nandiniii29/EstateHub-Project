import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { formatCurrency } from '../../utils/format.js';
import {
  IconMessageSquare,
  IconClock,
  IconShield,
  IconUser,
  IconArrowRight,
  IconClose,
} from '../../components/icons.jsx';

export default function ProfileInquiriesTab() {
  const { userInquiries, cancelInquiry } = useApp();
  const [filter, setFilter] = useState('All');

  const filteredInquiries = useMemo(() => {
    if (filter === 'All') return userInquiries;
    return userInquiries.filter((inq) => inq.status === filter);
  }, [userInquiries, filter]);

  const counts = useMemo(() => {
    return {
      All: userInquiries.length,
      Pending: userInquiries.filter((i) => i.status === 'Pending').length,
      Contacted: userInquiries.filter((i) => i.status === 'Contacted').length,
      Resolved: userInquiries.filter((i) => i.status === 'Resolved').length,
      Cancelled: userInquiries.filter((i) => i.status === 'Cancelled').length,
    };
  }, [userInquiries]);

  function getStatusBadgeClass(status) {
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

  async function handleCancel(id) {
    if (window.confirm('Are you sure you want to cancel this inquiry?')) {
      const result = await cancelInquiry(id);
      if (!result.success) window.alert(result.message || 'Unable to cancel inquiry.');
    }
  }

  return (
    <div className="card profile-section-card profile-inquiries-page">
      <div className="profile-section-heading">
        <div>
          <span className="profile-eyebrow">Communication</span>
          <h3>My Inquiries</h3>
          <p>Track your conversations and tour requests with agents and property owners.</p>
        </div>
        <IconMessageSquare />
      </div>

      {/* Filter Tabs */}
      <div className="inquiry-filters">
        {['All', 'Pending', 'Contacted', 'Resolved', 'Cancelled'].map((statusKey) => (
          <button
            key={statusKey}
            type="button"
            className={`inquiry-filter-btn ${filter === statusKey ? 'active' : ''}`}
            onClick={() => setFilter(statusKey)}
          >
            {statusKey} ({counts[statusKey] || 0})
          </button>
        ))}
      </div>

      {/* Inquiry List */}
      {filteredInquiries.length === 0 ? (
        <div className="inquiry-empty-state">
          <IconMessageSquare />
          <h4>No {filter === 'All' ? '' : filter.toLowerCase()} inquiries found</h4>
          <p>
            {filter === 'All'
              ? 'You have not submitted any property inquiries yet.'
              : `You have no inquiries with "${filter}" status.`}
          </p>
          <Link to="/properties" className="btn btn-navy btn-sm">
            Browse Properties & Inquire
          </Link>
        </div>
      ) : (
        <div className="inquiry-list">
          {filteredInquiries.map((inquiry) => {
            const dateStr = inquiry.createdAt
              ? new Date(inquiry.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Recent';

            return (
              <div key={inquiry.id} className="inquiry-item card">
                <div className="inquiry-item-top">
                  {inquiry.propertyImage && (
                    <img
                      src={inquiry.propertyImage}
                      alt={inquiry.propertyTitle}
                      className="inquiry-prop-img"
                    />
                  )}
                  <div className="inquiry-prop-info">
                    <span className="inquiry-ref">Ref: {inquiry.id}</span>
                    <h4>
                      <Link to={`/property/${inquiry.propertyId}`}>{inquiry.propertyTitle}</Link>
                    </h4>
                    <p className="inquiry-location">{inquiry.propertyLocation}</p>
                    {inquiry.propertyPrice && (
                      <span className="inquiry-price">
                        {formatCurrency(inquiry.propertyPrice)}
                        {inquiry.propertyPurpose === 'Rent' && ' / month'}
                      </span>
                    )}
                  </div>
                  <div className="inquiry-status-col">
                    <span className={`inquiry-badge ${getStatusBadgeClass(inquiry.status)}`}>
                      {inquiry.status}
                    </span>
                    <span className="inquiry-type-tag">{inquiry.inquiryType}</span>
                  </div>
                </div>

                <div className="inquiry-item-details">
                  <div className="inquiry-rep-pill">
                    {inquiry.recipientType === 'Agent' ? <IconShield /> : <IconUser />}
                    <span>
                      Sent to {inquiry.recipientType}: <strong>{inquiry.recipientName}</strong>
                    </span>
                  </div>

                  {inquiry.preferredDate && (
                    <div className="inquiry-date-pill">
                      <IconClock /> Requested Date: <strong>{inquiry.preferredDate}</strong>
                    </div>
                  )}
                </div>

                <div className="inquiry-message-box">
                  <small>Your Message:</small>
                  <p>&ldquo;{inquiry.message}&rdquo;</p>
                </div>

                <div className="inquiry-item-footer">
                  <span className="inquiry-timestamp">
                    <IconClock /> Submitted {dateStr}
                  </span>
                  <div className="inquiry-actions">
                    {inquiry.status === 'Pending' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm inquiry-cancel-btn"
                        onClick={() => handleCancel(inquiry.id)}
                      >
                        <IconClose /> Cancel Inquiry
                      </button>
                    )}
                    <Link
                      to={`/property/${inquiry.propertyId}`}
                      className="btn btn-outline-dark btn-sm"
                    >
                      View Property <IconArrowRight />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
