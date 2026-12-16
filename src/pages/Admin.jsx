import { NavLink, Outlet } from 'react-router-dom';
import { useApp } from  '../context/useApp.js';
import './Admin.css';

export default function Admin() {
  const { allProperties, inquiries, registeredUsers } = useApp();

  const pendingPropertiesCount = (allProperties || []).filter(
    (p) => p.status === 'Pending'
  ).length;

  const pendingInquiriesCount = (inquiries || []).filter(
    (i) => i.status === 'Pending'
  ).length;

  const totalUsersCount = (registeredUsers || []).length ; 

  return (
    <div className="simple-page admin-page">
      <div className="container">
        <h1>Admin Dashboard</h1>

        <p>
          Monitor EstateHub properties, review listing approvals, manage inquiries, and track real platform activity.
        </p>

        <div className="admin-layout">
          <nav className="admin-nav card">
            <NavLink
              to="/admin"
              end
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Overview
            </NavLink>

            <NavLink
              to="/admin/properties"
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span>Properties</span>
              {pendingPropertiesCount > 0 ? (
                <span className="admin-nav-badge warning">
                  {pendingPropertiesCount} pending
                </span>
              ) : (
                <span className="admin-nav-badge">
                  {allProperties?.length || 0}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/admin/inquiries"
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span>Inquiries</span>
              {pendingInquiriesCount > 0 ? (
                <span className="admin-nav-badge warning">
                  {pendingInquiriesCount} new
                </span>
              ) : (
                <span className="admin-nav-badge">
                  {inquiries?.length || 0}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/admin/users"
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span>Users</span>
              <span className="admin-nav-badge">{totalUsersCount}</span>
            </NavLink>
          </nav>

          <div className="admin-content">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}