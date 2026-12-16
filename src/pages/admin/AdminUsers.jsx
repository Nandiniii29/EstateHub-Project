
import { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import {
  IconSearch,
  IconHeart,
  IconMessageSquare,
  IconMail,
  IconPhone,
} from '../../components/icons.jsx';

export default function AdminUsers() {
  const {
    registeredUsers = [],
    registeredUsersLoading = false,
    registeredUsersError = null,
    favoriteStore = {},
    inquiries = [],
  } = useApp();

  const [search, setSearch] = useState('');

  // Use database accounts directly. Do not add a hard-coded admin.
  // Deduplicate accounts using normalized email or ID.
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

  const filteredAccounts = useMemo(() => {
    if (!search.trim()) return allAccounts;

    const q = search.toLowerCase();

    return allAccounts.filter(
      (acc) =>
        acc.name?.toLowerCase().includes(q) ||
        acc.email?.toLowerCase().includes(q) ||
        acc.city?.toLowerCase().includes(q)
    );
  }, [allAccounts, search]);

  return (
    <div className="admin-users-page">
      <div className="admin-card-heading">
        <div>
          <h2>Registered Accounts &amp; User Directory</h2>
          <p>
            Real user accounts registered in EstateHub, along with platform
            roles and activity.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div
        className="admin-search-box card"
        style={{
          marginBottom: 'var(--space-4)',
          padding: '10px 16px',
        }}
      >
        <IconSearch />

        <input
          type="text"
          placeholder="Search accounts by name, email, or city..."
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

      {registeredUsersLoading && (
        <p style={{ padding: '12px 0' }}>
          Loading registered accounts from database...
        </p>
      )}

      {registeredUsersError && (
        <p
          role="alert"
          style={{
            color: 'var(--danger, #b42318)',
            padding: '12px 0',
          }}
        >
          {registeredUsersError}
        </p>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Contact Details</th>
              <th>City</th>
              <th>Role</th>
              <th>Activity (Saves / Inquiries)</th>
              <th>Joined</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {!registeredUsersLoading &&
              filteredAccounts.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    style={{
                      textAlign: 'center',
                      padding: '24px',
                    }}
                  >
                    {search
                      ? 'No accounts match your search.'
                      : 'No registered accounts found.'}
                  </td>
                </tr>
              )}

            {filteredAccounts.map((entry, index) => {
              const userId = entry.id ?? entry.user_id;

              const userFavorites =
                favoriteStore[userId] || [];

              const userInquiryCount = inquiries.filter(
                (i) =>
                  i.userId === userId ||
                  i.seekerEmail?.toLowerCase() ===
                    entry.email?.toLowerCase()
              ).length;

              const rowKey =
                entry.email?.trim().toLowerCase() ||
                userId ||
                `account-${index}`;

              return (
                <tr key={rowKey}>
                  <td>
                    <div className="admin-user-name">
                      <span className="admin-user-avatar">
                        {entry.name?.charAt(0).toUpperCase()}
                      </span>

                      <div>
                        <strong>{entry.name}</strong>

                        {userId && (
                          <span
                            style={{
                              fontSize: '0.72rem',
                              color: 'var(--text-muted)',
                            }}
                          >
                            ID: {userId}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        fontSize: '0.8rem',
                      }}
                    >
                      <a
                        href={`mailto:${entry.email}`}
                        style={{ color: 'var(--navy)' }}
                      >
                        <IconMail
                          style={{
                            width: '12px',
                            height: '12px',
                            verticalAlign: 'middle',
                            marginRight: '4px',
                          }}
                        />
                        {entry.email}
                      </a>

                      {entry.phone && entry.phone !== '—' && (
                        <a
                          href={`tel:${entry.phone}`}
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <IconPhone
                            style={{
                              width: '12px',
                              height: '12px',
                              verticalAlign: 'middle',
                              marginRight: '4px',
                            }}
                          />
                          {entry.phone}
                        </a>
                      )}
                    </div>
                  </td>

                  <td>{entry.city || 'Not provided'}</td>

                  <td>
                    <span
                      className={`admin-role ${
                        entry.role === 'admin' ? 'role-admin' : ''
                      }`}
                    >
                      {entry.role}
                    </span>
                  </td>

                  <td>
                    <div
                      style={{
                        display: 'flex',
                        gap: '10px',
                        fontSize: '0.78rem',
                      }}
                    >
                      <span title="Properties saved in favorites">
                        <IconHeart
                          style={{
                            width: '14px',
                            height: '14px',
                            color: 'var(--gold)',
                            verticalAlign: 'middle',
                          }}
                        />{' '}
                        {userFavorites.length}
                      </span>

                      <span title="Inquiries submitted">
                        <IconMessageSquare
                          style={{
                            width: '14px',
                            height: '14px',
                            color: 'var(--navy)',
                            verticalAlign: 'middle',
                          }}
                        />{' '}
                        {userInquiryCount}
                      </span>
                    </div>
                  </td>

                  <td>{entry.joined || '—'}</td>

                  <td>
                    <span className="admin-status status-approved">
                      {entry.status || 'Active'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
