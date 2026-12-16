import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/useApp.js';
import {
  IconPhone,
  IconSend,
  IconCheckCircle,
  IconAlertCircle,
  IconUser,
  IconShield,
} from './icons.jsx';
import './ContactPropertyForm.css';

export default function ContactPropertyForm({ property }) {
  const { user, submitInquiry } = useApp();

  const [recipientType, setRecipientType] = useState('Agent'); // 'Agent' or 'Owner'
  const [inquiryType, setInquiryType] = useState('Ask Question');
  const [preferredDate, setPreferredDate] = useState('');

  const [form, setForm] = useState({
    seekerName: user?.name || '',
    seekerEmail: user?.email || '',
    seekerPhone: user?.phone || '',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState(null);

  // Never invent contact identities, phone numbers, or verification claims.
  const representative = recipientType === 'Agent'
    ? { name: property.agent?.name || '', title: property.agent?.title || 'Agent contact not provided', phone: property.agent?.phone || '', badge: property.agent?.verified ? 'Verified' : '' }
    : { name: property.owner?.name || '', title: 'Property owner contact', phone: property.owner?.phone || '', badge: '' };
  const representativeLabel = representative.name || (recipientType === 'Agent' ? 'Agent details unavailable' : 'Owner details unavailable');

  function validate() {
    const errs = {};
    const name = form.seekerName.trim();
    const email = form.seekerEmail.trim().toLowerCase();
    const phone = form.seekerPhone.trim();
    const message = form.message.trim();

    if (!name || name.length < 2) {
      errs.seekerName = 'Please enter your name (at least 2 letters).';
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      errs.seekerEmail = 'Please provide a valid email address.';
    }
    if (!phone || !/^\d{10}$/.test(phone)) {
      errs.seekerPhone = 'Please provide a valid 10-digit phone number.';
    }
    if (!message || message.length < 10) {
      errs.message = 'Please enter a message of at least 10 characters.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);

    const payload = {
      propertyId: property.id,
      propertyTitle: property.title,
      propertyLocation: `${property.locality}, ${property.city}`,
      propertyPrice: property.price,
      propertyPurpose: property.purpose,
      propertyImage: property.images?.[0] || '',
      recipientType,
      recipientName: representative.name,
      seekerName: form.seekerName.trim(),
      seekerEmail: form.seekerEmail.trim().toLowerCase(),
      seekerPhone: form.seekerPhone.trim(),
      inquiryType,
      preferredDate: inquiryType === 'Schedule Tour' ? preferredDate : '',
      message: form.message.trim(),
    };

    try {
      const res = await submitInquiry(payload);
      if (res.success) {
        setSubmittedInquiry(res.inquiry);
        setForm((prev) => ({ ...prev, message: '' }));
        setErrors({});
      } else {
        setErrors({ form: res.error || res.message || 'Could not send inquiry. Please check your inputs.' });
      }
    } catch (error) {
      setErrors({ form: error.message || 'Could not send inquiry. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card pd-contact-card">
      <div className="pd-contact-header">
        <h3>Contact Property</h3>
        <p>Send an inquiry about this listing. Contact details are shown only when provided.</p>
      </div>

      {/* Recipient Toggle: Agent vs Owner */}
      <div className="contact-recipient-toggle">
        <button
          type="button"
          className={`toggle-btn ${recipientType === 'Agent' ? 'active' : ''}`}
          onClick={() => {
            setRecipientType('Agent');
            setSubmittedInquiry(null);
          }}
        >
          <IconShield /> EstateHub Agent
        </button>
        <button
          type="button"
          className={`toggle-btn ${recipientType === 'Owner' ? 'active' : ''}`}
          onClick={() => {
            setRecipientType('Owner');
            setSubmittedInquiry(null);
          }}
        >
          <IconUser /> Property Owner
        </button>
      </div>

      {/* Representative Info Box */}
      <div className="contact-rep-info">
        <div className="rep-avatar">
          {recipientType === 'Agent' ? 'AG' : 'OW'}
        </div>
        <div className="rep-details">
          <strong>{representativeLabel}</strong>
          <span>{representative.title}</span>
          {representative.badge && <small className="rep-badge">✓ {representative.badge}</small>}
        </div>
        {representative.phone ? <a href={`tel:${representative.phone}`} className="rep-phone-link" title="Call directly"><IconPhone /></a> : null}
      </div>

      {/* Success Confirmation State */}
      {submittedInquiry ? (
        <div className="contact-success-box">
          <div className="success-icon">
            <IconCheckCircle />
          </div>
          <h4>Inquiry Sent Successfully!</h4>
          <p>
            Your inquiry has been saved in EstateHub. This demo does not send messages directly to the owner or agent.
            Reference ID: <code>{submittedInquiry.id}</code>.
          </p>
          {user ? (
            <Link to="/profile/inquiries" className="btn btn-navy btn-sm btn-block">
              View in Inquiry History
            </Link>
          ) : (
            <p className="success-note">
              Sign in to your EstateHub account anytime to track responses and inquiries.
            </p>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-block"
            onClick={() => setSubmittedInquiry(null)}
            style={{ marginTop: '8px' }}
          >
            Send Another Message
          </button>
        </div>
      ) : (
        /* Contact Form */
        <form onSubmit={handleSubmit} className="contact-form" noValidate>
          {errors.form && (
            <div className="contact-error-banner">
              <IconAlertCircle /> {errors.form}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="seekerName">Your Name</label>
            <input
              id="seekerName"
              name="seekerName"
              type="text"
              value={form.seekerName}
              onChange={handleChange}
              placeholder="e.g. Rahul Sharma"
              className={errors.seekerName ? 'input-error' : ''}
              required
            />
            {errors.seekerName && <span className="field-error">{errors.seekerName}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="seekerEmail">Email Address</label>
            <input
              id="seekerEmail"
              name="seekerEmail"
              type="email"
              value={form.seekerEmail}
              onChange={handleChange}
              placeholder="e.g. rahul@example.com"
              className={errors.seekerEmail ? 'input-error' : ''}
              required
            />
            {errors.seekerEmail && <span className="field-error">{errors.seekerEmail}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="seekerPhone">Phone Number</label>
            <input
              id="seekerPhone"
              name="seekerPhone"
              type="tel"
              value={form.seekerPhone}
              onChange={handleChange}
              placeholder="10-digit mobile number"
              maxLength={10}
              className={errors.seekerPhone ? 'input-error' : ''}
              required
            />
            {errors.seekerPhone && <span className="field-error">{errors.seekerPhone}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="inquiryType">Inquiry Type</label>
            <select
              id="inquiryType"
              value={inquiryType}
              onChange={(e) => setInquiryType(e.target.value)}
            >
              <option value="Ask Question">Ask Question</option>
              <option value="Schedule Tour">Schedule Property Tour</option>
              <option value="Price Negotiation">Price Negotiation</option>
              <option value="Request Callback">Request Immediate Callback</option>
            </select>
          </div>

          {inquiryType === 'Schedule Tour' && (
            <div className="form-field">
              <label htmlFor="preferredDate">Preferred Tour Date</label>
              <input
                id="preferredDate"
                type="date"
                value={preferredDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setPreferredDate(e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="message">Message</label>
            <textarea
              id="message"
              name="message"
              rows={3}
              value={form.message}
              onChange={handleChange}
              placeholder={`Hi, I am interested in ${property.title} in ${property.locality}. Please share more details.`}
              className={errors.message ? 'input-error' : ''}
              required
            />
            {errors.message && <span className="field-error">{errors.message}</span>}
          </div>

          <button
            type="submit"
            className="btn btn-navy btn-block"
            disabled={submitting}
          >
            <IconSend /> {submitting ? 'Sending...' : `Send Inquiry to ${recipientType}`}
          </button>
        </form>
      )}
    </div>
  );
}
