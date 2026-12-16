
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { formatCompactPrice } from '../../utils/format.js';
import {
  IconMessageSquare,
  IconAlertCircle,
} from '../../components/icons.jsx';

export default function AdminOverview() {
  const {
    allProperties = [],
    registeredUsers = [],
    inquiries = [],
    favoriteStore = {},
    propertiesLoading,
  } = useApp();

  // Use the accounts returned by the admin API.
  // Do not prepend another hard-coded administrator.
  const allAccounts = useMemo(() => {
    const byIdentity = new Map();

    registeredUsers.forEach((account, index) => {
      const email = account.email?.trim().toLowerCase();
      const id = account.id ?? account.user_id;

      const identity = email
        ? `email:${email}`
        : id
          ? `id:${id}`
          : `row:${index}`;

      if (!byIdentity.has(identity)) {
        byIdentity.set(identity, {
          ...account,
          id: id ?? account.id,
        });
      }
    });

    return Array.from(byIdentity.values());
  }, [registeredUsers]);

  // Total favorites
  const totalFavoritesCount = useMemo(() => {
    return Object.values(favoriteStore || {}).reduce(
      (sum, list) =>
        sum + (Array.isArray(list) ? list.length : 0),
      0
    );
  }, [favoriteStore]);

  // Property status counts
  const propertyCounts = useMemo(() => {
    return {
      total: allProperties.length,
      approved: allProperties.filter(
        (p) => p.status === 'Approved'
      ).length,
      pending: allProperties.filter(
        (p) => p.status === 'Pending'
      ).length,
      rejected: allProperties.filter(
        (p) => p.status === 'Rejected'
      ).length,
      forSale: allProperties.filter(
        (p) => p.purpose === 'Buy'
      ).length,
      forRent: allProperties.filter(
        (p) => p.purpose === 'Rent'
      ).length,
    };
  }, [allProperties]);

  // Inquiry counts
  const inquiryCounts = useMemo(() => {
    return {
      total: inquiries.length,
      pending: inquiries.filter(
        (i) => i.status === 'Pending'
      ).length,
      contacted: inquiries.filter(
        (i) => i.status === 'Contacted'
      ).length,
      resolved: inquiries.filter(
        (i) => i.status === 'Resolved'
      ).length,
    };
  }, [inquiries]);

  // Most favorited properties
  const mostFavorited = useMemo(() => {
    const saveCounts = {};

    Object.values(favoriteStore || {}).forEach((favList) => {
      if (Array.isArray(favList)) {
        favList.forEach((id) => {
          saveCounts[id] = (saveCounts[id] || 0) + 1;
        });
      }
    });

    return allProperties
      .map((property) => ({
        ...property,
        saves: saveCounts[property.id] || 0,
      }))
      .sort((a, b) => {
        if (b.saves !== a.saves) {
          return b.saves - a.saves;
        }

        return (
          (b.featured ? 1 : 0) -
          (a.featured ? 1 : 0)
        );
      })
      .slice(0, 5);
  }, [allProperties, favoriteStore]);

  const adminCount = allAccounts.filter(
    (account) => account.role === 'admin'
  ).length;

  const seekerCount = allAccounts.length - adminCount;

  return (
    <div className="admin-overview">
      {/* Summary Metrics */}
      <div className="admin-summary-grid">
        <div className="card admin-summary-card">
          <span>Total Properties</span>
          <strong>
            {propertiesLoading ? '—' : propertyCounts.total}
          </strong>
          <small
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.74rem',
            }}
          >
            {propertyCounts.approved} Approved ·{' '}
            {propertyCounts.pending} Pending
          </small>
        </div>

        <div className="card admin-summary-card">
          <span>Registered Users</span>
          <strong>{allAccounts.length}</strong>
          <small
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.74rem',
            }}
          >
            {seekerCount} Seekers + {adminCount} Admin
          </small>
        </div>

        <div className="card admin-summary-card">
          <span>Property Inquiries</span>
          <strong
            style={{
              color:
                inquiryCounts.pending > 0
                  ? '#b45309'
                  : 'var(--navy)',
            }}
          >
            {inquiryCounts.total}
          </strong>
          <small
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.74rem',
            }}
          >
            {inquiryCounts.pending} Pending ·{' '}
            {inquiryCounts.resolved} Resolved
          </small>
        </div>

        <div className="card admin-summary-card">
          <span>Total Saved Favorites</span>
          <strong>{totalFavoritesCount}</strong>
          <small
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.74rem',
            }}
          >
            Across all seeker accounts
          </small>
        </div>
      </div>

      {/* Pending Action Banner */}
      {(propertyCounts.pending > 0 ||
        inquiryCounts.pending > 0) && (
        <div className="admin-pending-alert card">
          <IconAlertCircle />

          <div className="alert-text">
            <strong>Action Required:</strong>

            <span>
              {propertyCounts.pending > 0 &&
                ` ${propertyCounts.pending} property listing(s) awaiting approval.`}

              {inquiryCounts.pending > 0 &&
                ` ${inquiryCounts.pending} new inquiry request(s) awaiting response.`}
            </span>
          </div>

          <div className="alert-actions">
            {propertyCounts.pending > 0 && (
              <Link
                to="/admin/properties"
                className="btn btn-primary btn-sm"
              >
                Review Listings
              </Link>
            )}

            {inquiryCounts.pending > 0 && (
              <Link
                to="/admin/inquiries"
                className="btn btn-navy btn-sm"
              >
                View Inquiries
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Dashboard Rows */}
      <div className="admin-dashboard-grid">
        {/* Most Favorited Properties */}
        <section className="card admin-dashboard-card">
          <div className="admin-card-heading">
            <div>
              <h2>Most Popular Listings</h2>
              <p>
                Properties receiving the highest saves from seekers.
              </p>
            </div>

            <Link to="/admin/properties">Manage All</Link>
          </div>

          {propertiesLoading ? (
            <p>Loading property activity...</p>
          ) : mostFavorited.length === 0 ? (
            <p>No properties available.</p>
          ) : (
            <div className="admin-favorite-list">
              {mostFavorited.map((property, index) => (
                <div
                  className="admin-favorite-item"
                  key={property.id ?? `property-${index}`}
                >
                  <span className="admin-rank">
                    {index + 1}
                  </span>

                  <img
                    src={property.images?.[0]}
                    alt={property.title}
                  />

                  <div>
                    <strong>
                      <Link
                        to={`/property/${property.id}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {property.title}
                      </Link>
                    </strong>

                    <span>
                      {property.locality}, {property.city} ·{' '}
                      {property.type}
                    </span>

                    <span>
                      {formatCompactPrice(property.price)}
                    </span>
                  </div>

                  <b>
                    {property.saves}
                    <small>
                      {' '}
                      {property.saves === 1 ? 'save' : 'saves'}
                    </small>
                  </b>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Registered Users */}
        <section className="card admin-dashboard-card">
          <div className="admin-card-heading">
            <div>
              <h2>Registered Users</h2>
              <p>
                Active accounts in the EstateHub user store.
              </p>
            </div>

            <Link to="/admin/users">
              View All ({allAccounts.length})
            </Link>
          </div>

          <div className="admin-user-list">
            {allAccounts.slice(0, 5).map((account, index) => {
              const accountId =
                account.id ?? account.user_id;

              const userKey =
                account.email?.trim().toLowerCase() ||
                accountId ||
                `account-${index}`;

              return (
                <div
                  className="admin-user-item"
                  key={userKey}
                >
                  <span className="admin-user-avatar">
                    {account.name?.charAt(0).toUpperCase()}
                  </span>

                  <div>
                    <strong>{account.name}</strong>
                    <span>{account.email}</span>
                  </div>

                  <small
                    className={
                      account.role === 'admin'
                        ? 'role-badge-admin'
                        : ''
                    }
                  >
                    {account.role === 'admin'
                      ? 'Admin'
                      : account.joined || 'Member'}
                  </small>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Inquiries */}
      <section
        className="card admin-dashboard-card"
        style={{ marginTop: 'var(--space-5)' }}
      >
        <div className="admin-card-heading">
          <div>
            <h2>Recent Property Inquiries</h2>
            <p>
              Latest seeker questions and tour requests submitted
              on properties.
            </p>
          </div>

          <Link to="/admin/inquiries">
            Manage Inquiries ({inquiries.length})
          </Link>
        </div>

        {inquiries.length === 0 ? (
          <div
            style={{
              padding: '24px',
              textAlign: 'center',
              color: 'var(--text-muted)',
            }}
          >
            <IconMessageSquare
              style={{
                width: '32px',
                height: '32px',
                margin: '0 auto 8px',
                color: 'var(--gold)',
              }}
            />

            <p style={{ margin: 0 }}>
              No inquiries submitted yet. When users submit
              inquiries on property detail pages, they will appear
              here in real time.
            </p>
          </div>
        ) : (
          <div className="admin-inquiries-preview-list">
            {inquiries.slice(0, 4).map((inq, index) => {
              const dateStr = inq.createdAt
                ? new Date(inq.createdAt).toLocaleDateString(
                    'en-IN',
                    {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    }
                  )
                : 'Recent';

              return (
                <div
                  key={inq.id ?? `inquiry-${index}`}
                  className="admin-inquiry-preview-row"
                >
                  <div className="preview-prop">
                    <strong>{inq.propertyTitle}</strong>
                    <span>{inq.propertyLocation}</span>
                  </div>

                  <div className="preview-seeker">
                    <strong>{inq.seekerName}</strong>
                    <small>{inq.seekerEmail}</small>
                  </div>

                  <div className="preview-type">
                    <span className="type-pill">
                      {inq.inquiryType}
                    </span>
                    <small>{dateStr}</small>
                  </div>

                  <div className="preview-status">
                    <span
                      className={`status-chip ${
                        inq.status === 'Resolved'
                          ? 'chip-resolved'
                          : inq.status === 'Contacted'
                            ? 'chip-contacted'
                            : 'chip-pending'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Platform Quick Links */}
      <section
        className="card admin-dashboard-card admin-quick-actions"
        style={{ marginTop: 'var(--space-5)' }}
      >
        <div className="admin-card-heading">
          <div>
            <h2>Platform Modules</h2>
            <p>
              Direct navigation across administrative sections.
            </p>
          </div>
        </div>

        <div className="admin-action-grid">
          <Link
            to="/admin/properties"
            className="admin-action-card"
          >
            <strong>Listing Management</strong>
            <span>
              Review, approve, reject, edit, or create property
              listings.
            </span>
          </Link>

          <Link
            to="/admin/inquiries"
            className="admin-action-card"
          >
            <strong>Inquiry Management</strong>
            <span>
              Track seeker inquiries, respond to tour requests,
              and update contact status.
            </span>
          </Link>

          <Link
            to="/admin/users"
            className="admin-action-card"
          >
            <strong>User Directory</strong>
            <span>
              Inspect registered accounts, contact details, and
              platform engagement.
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
