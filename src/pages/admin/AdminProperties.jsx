import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAdminProperties } from '../../hooks/useAdminProperties.js';
import { formatCompactPrice, formatArea } from '../../utils/format.js';
import {
  IconEdit,
  IconTrash,
  IconPlus,
  IconCheck,
  IconClose,
  IconFilter,
} from '../../components/icons.jsx';

const emptyForm = {
  title: '',
  city: 'Chandigarh',
  locality: 'Sector 17',
  type: 'Apartment',
  purpose: 'Buy',
  price: '',
  beds: '2',
  baths: '2',
  area: '',
  furnishing: 'Semi Furnished',
  possession: 'Ready to Move',
  status: 'Approved',
  highlights: 'Spacious Living & Dining, Prime Location',
  imageUrl: '',
};

export default function AdminProperties() {
  const {
    properties,
    loading,
    addProperty,
    updateProperty,
    deleteProperty,
    approveProperty,
    rejectProperty,
  } = useAdminProperties();

  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const counts = useMemo(() => {
    const list = properties || [];
    return {
      all: list.length,
      approved: list.filter((p) => p.status === 'Approved').length,
      pending: list.filter((p) => p.status === 'Pending').length,
      rejected: list.filter((p) => p.status === 'Rejected').length,
    };
  }, [properties]);

  const filteredProperties = useMemo(() => {
    if (statusFilter === 'All') return properties;
    return properties.filter((p) => p.status === statusFilter);
  }, [properties, statusFilter]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function startEdit(property) {
    setEditingId(property.id);
    setForm({
      title: property.title || '',
      city: property.city || 'Chandigarh',
      locality: property.locality || 'Sector 17',
      type: property.type || 'Apartment',
      purpose: property.purpose || 'Buy',
      price: property.price || '',
      beds: property.beds ?? '2',
      baths: property.baths ?? '2',
      area: property.area || '',
      furnishing: property.furnishing || 'Semi Furnished',
      possession: property.possession || 'Ready to Move',
      status: property.status || 'Approved',
      highlights: (property.highlights || []).join(', '),
      imageUrl: property.images?.[0] || '',
    });
    setShowForm(true);
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const highlightsArray = form.highlights
      ? form.highlights.split(',').map((s) => s.trim()).filter(Boolean)
      : ['Prime Location'];

    const payload = {
      title: form.title.trim(),
      city: form.city.trim(),
      locality: form.locality.trim(),
      type: form.type,
      purpose: form.purpose,
      price: Number(form.price) || 0,
      beds: Number(form.beds) || 0,
      baths: Number(form.baths) || 0,
      area: Number(form.area) || 0,
      furnishing: form.furnishing,
      possession: form.possession,
      address: `${form.locality.trim()}, ${form.city.trim()}`,
      status: form.status || 'Approved',
      highlights: highlightsArray,
      images: form.imageUrl.trim()
        ? [form.imageUrl.trim()]
        : ['https://images.unsplash.com/photo-1568605114967-8130f3a36994?q=80&w=1400&auto=format&fit=crop'],
      amenities: ['Lift', '24/7 Security', 'Parking', 'Power Backup'],
      description: `${form.title} located in ${form.locality}, ${form.city}. Features ${form.area} sq.ft. of prime residential/commercial space.`,
    };

    const result = editingId
      ? await updateProperty(editingId, payload)
      : await addProperty(payload);

    if (!result?.success) {
      window.alert(result?.message || 'Unable to save property.');
      return;
    }
    resetForm();
  }

  async function handleReject(id) {
    const reason = window.prompt(
      'Enter rejection reason for this listing:',
      'Incomplete details or documentation.'
    );
    if (reason !== null) {
      const result = await rejectProperty(id, reason);
      if (!result?.success) window.alert(result?.message || 'Unable to reject listing.');
    }
  }

  async function handleDelete(id) {
    if (window.confirm('Are you sure you want to delete this listing?')) {
      const result = await deleteProperty(id);
      if (!result?.success) window.alert(result?.message || 'Unable to delete listing.');
    }
  }

  async function handleApprove(id) {
    const result = await approveProperty(id);
    if (!result?.success) window.alert(result?.message || 'Unable to approve listing.');
  }

  return (
    <div className="admin-properties-page">
      <div
        className="admin-content-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-4)',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Property Management & Approvals</h2>
          <p style={{ margin: 0, fontSize: '0.84rem' }}>
            Review, approve, reject, add, and update properties on EstateHub.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
        >
          <IconPlus /> {showForm ? 'Close Form' : 'Add New Listing'}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="admin-status-filters card" style={{ marginBottom: 'var(--space-4)', padding: '10px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--navy)' }}>
            <IconFilter /> Status Filter:
          </span>
          {[
            { key: 'All', label: `All Listings (${counts.all})` },
            { key: 'Approved', label: `Approved (${counts.approved})` },
            { key: 'Pending', label: `Pending Approval (${counts.pending})` },
            { key: 'Rejected', label: `Rejected (${counts.rejected})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`chip-btn ${statusFilter === tab.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Form modal/accordion */}
      {showForm && (
        <form className="card admin-add-form" onSubmit={handleSubmit}>
          <h3>{editingId ? 'Edit Property Listing' : 'Add New Property Listing'}</h3>
          <div className="admin-form-grid">
            <div className="field">
              <label htmlFor="admin-title">Title *</label>
              <input
                id="admin-title"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Luxury 3 BHK Sky Villa"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="admin-city">City *</label>
              <input
                id="admin-city"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="e.g. Chandigarh"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="admin-locality">Locality *</label>
              <input
                id="admin-locality"
                name="locality"
                value={form.locality}
                onChange={handleChange}
                placeholder="e.g. Sector 17"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="admin-type">Property Type</label>
              <select id="admin-type" name="type" value={form.type} onChange={handleChange}>
                {['Apartment', 'Villa', 'Builder Floor', 'Plot', 'Farmhouse', 'Commercial'].map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="admin-purpose">Purpose</label>
              <select id="admin-purpose" name="purpose" value={form.purpose} onChange={handleChange}>
                <option value="Buy">For Sale (Buy)</option>
                <option value="Rent">For Rent</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="admin-price">Price (₹) *</label>
              <input
                id="admin-price"
                name="price"
                type="number"
                min="0"
                value={form.price}
                onChange={handleChange}
                placeholder="e.g. 8500000"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="admin-beds">Bedrooms</label>
              <input
                id="admin-beds"
                name="beds"
                type="number"
                min="0"
                value={form.beds}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="admin-baths">Bathrooms</label>
              <input
                id="admin-baths"
                name="baths"
                type="number"
                min="0"
                value={form.baths}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="admin-area">Area (sq.ft) *</label>
              <input
                id="admin-area"
                name="area"
                type="number"
                min="0"
                value={form.area}
                onChange={handleChange}
                placeholder="e.g. 1650"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="admin-status">Listing Approval Status</label>
              <select id="admin-status" name="status" value={form.status} onChange={handleChange}>
                <option value="Approved">Approved (Visible on public site)</option>
                <option value="Pending">Pending Approval (Under review)</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="admin-imageUrl">Main Photo URL (Optional)</label>
              <input
                id="admin-imageUrl"
                name="imageUrl"
                type="url"
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="https://images.unsplash.com/photo-..."
              />
            </div>

            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="admin-highlights">Highlights (Comma-separated)</label>
              <input
                id="admin-highlights"
                name="highlights"
                value={form.highlights}
                onChange={handleChange}
                placeholder="Corner Unit, Park Facing, Gated Society"
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <button type="submit" className="btn btn-primary">
              {editingId ? 'Save Changes' : 'Add Property'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Properties Table */}
      <div className="admin-table-wrap">
        <table className="admin-table admin-properties-table">
          <thead>
            <tr>
              <th>Property</th>
              <th>Location</th>
              <th>Type / Purpose</th>
              <th>Price & Area</th>
              <th>Approval Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>
                  Loading property listings…
                </td>
              </tr>
            )}
            {!loading && filteredProperties.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>
                  No properties found for &quot;{statusFilter}&quot;.
                </td>
              </tr>
            )}
            {!loading &&
              filteredProperties.map((property) => (
                <tr key={property.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={property.images?.[0]}
                        alt={property.title}
                        style={{ width: '48px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                      />
                      <div>
                        <strong>
                          <Link to={`/property/${property.id}`} target="_blank" rel="noreferrer">
                            {property.title}
                          </Link>
                        </strong>
                        <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          ID: {property.id}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span>{property.locality}, {property.city}</span>
                  </td>

                  <td>
                    <span>{property.type} · <strong>{property.purpose}</strong></span>
                  </td>

                  <td>
                    <div>
                      <strong style={{ color: 'var(--gold)' }}>
                        {formatCompactPrice(property.price)}
                        {property.purpose === 'Rent' && '/mo'}
                      </strong>
                      <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {formatArea(property.area)}
                      </span>
                    </div>
                  </td>

                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span
                        className={`admin-status ${
                          property.status === 'Approved'
                            ? 'status-approved'
                            : property.status === 'Pending'
                            ? 'status-pending'
                            : 'status-rejected'
                        }`}
                      >
                        {property.status || 'Approved'}
                      </span>
                      {property.status === 'Rejected' && property.rejectionReason && (
                        <small style={{ fontSize: '0.68rem', color: '#b91c1c' }}>
                          {property.rejectionReason}
                        </small>
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="admin-table-actions">
                      {/* One-click Approval / Rejection Controls */}
                      {property.status !== 'Approved' && (
                        <button
                          type="button"
                          className="action-approve"
                          title="Approve Listing"
                          onClick={() => handleApprove(property.id)}
                        >
                          <IconCheck /> Approve
                        </button>
                      )}

                      {property.status !== 'Rejected' && (
                        <button
                          type="button"
                          className="action-reject"
                          title="Reject Listing"
                          onClick={() => handleReject(property.id)}
                        >
                          <IconClose /> Reject
                        </button>
                      )}

                      <button
                        type="button"
                        title="Edit Property"
                        onClick={() => startEdit(property)}
                      >
                        <IconEdit /> Edit
                      </button>

                      <button
                        type="button"
                        title="Delete Property"
                        onClick={() => handleDelete(property.id)}
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
