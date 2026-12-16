
import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  useEffect,
} from 'react';

import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { fallbackProperties } from '../data/fallbackProperties.js';

export const AppContext = createContext(null);

const API_URL = 'http://localhost:5000/api';

const ADMIN_ACCOUNT = {
  name: 'EstateHub Admin',
  email: 'admin@estatehub.com',
  phone: '',
  city: '',
  role: 'admin',
};

// Convert MySQL inquiry rows (snake_case) into frontend objects (camelCase).
function mapInquiryFromDatabase(row) {
  return {
    id: String(row.id),
    userId: row.user_id || null,
    propertyId: row.property_id || null,
    propertyTitle: row.property_title || '',
    propertyLocation: row.property_location || '',
    propertyPrice: Number(row.property_price || 0),
    propertyPurpose: row.property_purpose || 'Buy',
    propertyImage: row.property_image || '',
    recipientType: row.recipient_type || 'Agent',
    recipientName: row.recipient_name || 'Property Representative',
    seekerName: row.seeker_name || '',
    seekerEmail: row.seeker_email || '',
    seekerPhone: row.seeker_phone || '',
    inquiryType: row.inquiry_type || 'Ask Question',
    preferredDate: row.preferred_date || '',
    message: row.message || '',
    status: row.status || 'Pending',
    createdAt: row.created_at || null,
  };
}

// Parse JSON columns returned by MySQL.
function parseJsonField(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (!value) return fallback;
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

// Convert a MySQL property row into the shape used by the React pages.
function mapPropertyFromDatabase(row) {
  return {
    ...row,
    id: String(row.id),
    title: row.title || '',
    purpose: row.purpose || 'Buy',
    type: row.type || 'Apartment',
    city: row.city || '',
    locality: row.locality || '',
    address: row.address || '',
    price: Number(row.price || 0),
    beds: Number(row.beds || 0),
    baths: Number(row.baths || 0),
    area: Number(row.area || 0),
    floor: row.floor ?? '',
    furnishing: row.furnishing || '',
    possession: row.possession || '',
    ageOfProperty: row.ageOfProperty ?? '',
    featured: Boolean(Number(row.featured || 0)),
    description: row.description || '',
    highlights: parseJsonField(row.highlights),
    amenities: parseJsonField(row.amenities),
    images: parseJsonField(row.images),
    status: row.status || 'Approved',
    rejectionReason: row.rejectionReason || '',
    createdAt: row.created_at || row.createdAt || null,
  };
}

// Safely read JSON responses from the backend.
async function readResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || 'Something went wrong.'
    );
  }

  return data;
}

export function AppProvider({ children }) {
  const [user, setUser] = useLocalStorage('estatehub_user', null);

  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [adminFavoriteStore, setAdminFavoriteStore] = useState({});

  // FAVORITES FROM MYSQL
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);

  // RECENTLY VIEWED
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  // GUEST RECENTLY VIEWED
  const [guestRecentlyViewed, setGuestRecentlyViewed] = useLocalStorage(
    'estatehub_recent',
    []
  );

  // COMPARE
  const [compareIds, setCompareIds] = useLocalStorage(
    'estatehub_compare',
    []
  );

  // INQUIRIES FROM MYSQL
  const [inquiries, setInquiries] = useState([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiriesError, setInquiriesError] = useState(null);

  // PROPERTY STORE
  const [baseProperties, setBaseProperties] = useState([]);
  const [propertiesLoading, setPropertiesLoading] = useState(true);
  const [propertiesError, setPropertiesError] = useState(null);

  // LOAD PROPERTIES FROM MYSQL
  useEffect(() => {
    let isCancelled = false;

    async function loadBaseProperties() {
      setPropertiesLoading(true);
      setPropertiesError(null);

      try {
        const response = await fetch(`${API_URL}/properties`);
        const data = await readResponse(response);

        if (!isCancelled) {
          setBaseProperties(Array.isArray(data) ? data.map(mapPropertyFromDatabase) : []);
        }
      } catch (error) {
        if (!isCancelled) {
          setPropertiesError(
            error.message || 'Could not load properties.'
          );
          setBaseProperties(fallbackProperties);
        }
      } finally {
        if (!isCancelled) {
          setPropertiesLoading(false);
        }
      }
    }

    loadBaseProperties();

    return () => {
      isCancelled = true;
    };
  }, []);

  // LOAD LOGGED-IN USER'S FAVORITES FROM MYSQL
  useEffect(() => {
    let cancelled = false;

    async function loadFavorites() {
      if (!user?.id) {
        setFavoriteIds([]);
        setFavoritesLoading(false);
        return;
      }

      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        setFavoriteIds([]);
        setFavoritesLoading(false);
        return;
      }

      setFavoritesLoading(true);

      try {
        const response = await fetch(`${API_URL}/favorites`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await readResponse(response);

        if (!cancelled) {
          setFavoriteIds(
            Array.isArray(data)
              ? data.map((item) => String(item.property_id))
              : []
          );
        }
      } catch (error) {
        console.error('Load favorites error:', error);

        if (!cancelled) {
          setFavoriteIds([]);
        }
      } finally {
        if (!cancelled) {
          setFavoritesLoading(false);
        }
      }
    }

    loadFavorites();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // LOAD RECENTLY VIEWED PROPERTIES
  useEffect(() => {
    let cancelled = false;

    async function loadRecentlyViewed() {
      // Guests use localStorage.
      if (!user?.id) {
        setRecentlyViewed(guestRecentlyViewed);
        return;
      }

      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        setRecentlyViewed([]);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/recently-viewed`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await readResponse(response);

        if (!cancelled) {
          setRecentlyViewed(
            Array.isArray(data)
              ? data.map((item) => String(item.property_id))
              : []
          );
        }
      } catch (error) {
        console.error('Load recently viewed error:', error);

        if (!cancelled) {
          setRecentlyViewed([]);
        }
      }
    }

    loadRecentlyViewed();

    return () => {
      cancelled = true;
    };
  }, [user?.id, guestRecentlyViewed]);

  // LOAD INQUIRIES FROM MYSQL
  useEffect(() => {
    let cancelled = false;

    async function loadInquiries() {
      if (!user?.id) {
        setInquiries([]);
        setInquiriesLoading(false);
        setInquiriesError(null);
        return;
      }

      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        setInquiries([]);
        setInquiriesLoading(false);
        return;
      }

      setInquiriesLoading(true);
      setInquiriesError(null);

      try {
        const response = await fetch(`${API_URL}/inquiries`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await readResponse(response);

        // Supports either a direct array or { inquiries: [...] }.
        const rows = Array.isArray(data)
          ? data
          : Array.isArray(data.inquiries)
            ? data.inquiries
            : [];

        if (!cancelled) {
          setInquiries(rows.map(mapInquiryFromDatabase));
        }
      } catch (error) {
        console.error('Load inquiries error:', error);

        if (!cancelled) {
          setInquiriesError(error.message);
          setInquiries([]);
        }
      } finally {
        if (!cancelled) {
          setInquiriesLoading(false);
        }
      }
    }

    loadInquiries();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);


  // LOAD REGISTERED USERS FOR ADMIN DASHBOARD
  useEffect(() => {
    let cancelled = false;

    async function loadAdminUsers() {
      const role = String(user?.role || '').toLowerCase();

      if (role !== 'admin') {
        setRegisteredUsers([]);
        return;
      }

      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        setRegisteredUsers([]);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/admin/users`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await readResponse(response);

        const users = Array.isArray(data)
          ? data
          : Array.isArray(data.users)
            ? data.users
            : [];

        if (!cancelled) {
          console.log('Admin users loaded:', users.length, users);
          setRegisteredUsers(users);
        }
      } catch (error) {
        console.error('Load admin users error:', error);

        if (!cancelled) {
          setRegisteredUsers([]);
        }
      }
    }

    loadAdminUsers();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // LOAD ALL USERS' FAVORITES FOR ADMIN DASHBOARD
  useEffect(() => {
    let cancelled = false;
    async function loadAdminFavorites() {
      if (user?.role !== 'admin') {
        setAdminFavoriteStore({});
        return;
      }
      const token = sessionStorage.getItem('estatehub_token');
      if (!token) return;
      try {
        const response = await fetch(`${API_URL}/admin/favorites`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const rows = await readResponse(response);
        const grouped = {};
        if (Array.isArray(rows)) {
          rows.forEach((row) => {
            const id = String(row.user_id);
            if (!grouped[id]) grouped[id] = [];
            grouped[id].push(String(row.property_id));
          });
        }
        if (!cancelled) setAdminFavoriteStore(grouped);
      } catch (error) {
        console.error('Load admin favorites error:', error);
        if (!cancelled) setAdminFavoriteStore({});
      }
    }
    loadAdminFavorites();
    return () => { cancelled = true; };
  }, [user?.id, user?.role]);

  // Properties are now read directly from MySQL.
  const allProperties = baseProperties;

  // APPROVED PROPERTIES
  const approvedProperties = useMemo(() => {
    return allProperties.filter(
      (property) => property.status === 'Approved'
    );
  }, [allProperties]);

  // PROPERTY MANAGEMENT ACTIONS (MYSQL)
  const addProperty = useCallback(async (propertyData) => {
    const token = sessionStorage.getItem('estatehub_token');
    if (!token) return { success: false, message: 'Please login again.' };

    const payload = {
      ...propertyData,
      status: propertyData.status || 'Pending',
      images: propertyData.images?.length ? propertyData.images : [],
      highlights: propertyData.highlights || [],
      amenities: propertyData.amenities || [],
    };

    try {
      const response = await fetch(`${API_URL}/properties`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await readResponse(response);
      const property = mapPropertyFromDatabase(data.property);
      setBaseProperties((prev) => [property, ...prev]);
      return { success: true, property, message: data.message };
    } catch (error) {
      console.error('Add property error:', error);
      return { success: false, message: error.message || 'Unable to add property.' };
    }
  }, []);

  const updateProperty = useCallback(async (id, patch) => {
    const token = sessionStorage.getItem('estatehub_token');
    if (!token) return { success: false, message: 'Please login again.' };

    const existing = allProperties.find((property) => String(property.id) === String(id));
    if (!existing) return { success: false, message: 'Property not found.' };
    const payload = {
      ...existing,
      ...patch,
      id: String(id),
      highlights: patch.highlights ?? existing.highlights ?? [],
      amenities: patch.amenities ?? existing.amenities ?? [],
      images: patch.images ?? existing.images ?? [],
    };

    try {
      const response = await fetch(`${API_URL}/properties/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await readResponse(response);
      const property = mapPropertyFromDatabase(data.property);
      setBaseProperties((prev) => prev.map((item) =>
        String(item.id) === String(id) ? property : item
      ));
      return { success: true, property, message: data.message };
    } catch (error) {
      console.error('Update property error:', error);
      return { success: false, message: error.message || 'Unable to update property.' };
    }
  }, [allProperties]);

  const deleteProperty = useCallback(async (id) => {
    const token = sessionStorage.getItem('estatehub_token');
    if (!token) return { success: false, message: 'Please login again.' };
    try {
      const response = await fetch(`${API_URL}/properties/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await readResponse(response);
      setBaseProperties((prev) => prev.filter((item) => String(item.id) !== String(id)));
      return { success: true, message: data.message };
    } catch (error) {
      console.error('Delete property error:', error);
      return { success: false, message: error.message || 'Unable to delete property.' };
    }
  }, []);

  const approveProperty = useCallback(
    (id) => updateProperty(id, { status: 'Approved', rejectionReason: '' }),
    [updateProperty]
  );

  const rejectProperty = useCallback(
    (id, reason = 'Listing does not meet platform criteria.') =>
      updateProperty(id, { status: 'Rejected', rejectionReason: reason }),
    [updateProperty]
  );

  // SUBMIT INQUIRY TO MYSQL
  const submitInquiry = useCallback(
    async (inquiryData) => {
      const seekerName = (inquiryData.seekerName || '').trim();

      const seekerEmail = (inquiryData.seekerEmail || '')
        .trim()
        .toLowerCase();

      const seekerPhone = (inquiryData.seekerPhone || '').trim();
      const message = (inquiryData.message || '').trim();

      if (!seekerName || seekerName.length < 2) {
        return {
          success: false,
          error: 'Please enter a valid full name (at least 2 characters).',
        };
      }

      if (!seekerEmail || !/^\S+@\S+\.\S+$/.test(seekerEmail)) {
        return {
          success: false,
          error: 'Please enter a valid email address.',
        };
      }

      if (!seekerPhone || !/^\d{10}$/.test(seekerPhone)) {
        return {
          success: false,
          error: 'Please enter a valid 10-digit phone number.',
        };
      }

      if (!message || message.length < 10) {
        return {
          success: false,
          error: 'Please write a message of at least 10 characters.',
        };
      }

      const token = sessionStorage.getItem('estatehub_token');

      const requestBody = {
        propertyId: inquiryData.propertyId || null,
        propertyTitle: inquiryData.propertyTitle || '',
        propertyLocation: inquiryData.propertyLocation || '',
        propertyPrice: Number(inquiryData.propertyPrice || 0),
        propertyPurpose: inquiryData.propertyPurpose || 'Buy',
        propertyImage: inquiryData.propertyImage || '',
        recipientType: inquiryData.recipientType || 'Agent',
        recipientName:
          inquiryData.recipientName || 'Property Representative',
        seekerName,
        seekerEmail,
        seekerPhone,
        inquiryType: inquiryData.inquiryType || 'Ask Question',
        preferredDate: inquiryData.preferredDate || '',
        message,
      };

      try {
        const response = await fetch(`${API_URL}/inquiries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
          body: JSON.stringify(requestBody),
        });

        const data = await readResponse(response);

        const newInquiry = {
          id: String(data.inquiryId || `inq-${Date.now()}`),
          ...requestBody,
          userId: user?.id || null,
          status: 'Pending',
          createdAt: new Date().toISOString(),
        };

        // Keep the UI updated immediately after a successful save.
        if (user?.id) {
          setInquiries((prev) => [
            newInquiry,
            ...prev.filter((item) => item.id !== newInquiry.id),
          ]);
        }

        return {
          success: true,
          inquiry: newInquiry,
          message: data.message || 'Inquiry submitted successfully.',
        };
      } catch (error) {
        console.error('Submit inquiry error:', error);

        return {
          success: false,
          error: error.message || 'Unable to submit inquiry.',
        };
      }
    },
    [user?.id]
  );

  // UPDATE INQUIRY STATUS IN MYSQL
  const updateInquiryStatus = useCallback(
    async (inquiryId, status) => {
      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        return {
          success: false,
          message: 'Please login again.',
        };
      }

      try {
        const response = await fetch(
          `${API_URL}/inquiries/${encodeURIComponent(inquiryId)}/status`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ status }),
          }
        );

        const data = await readResponse(response);

        setInquiries((prev) =>
          prev.map((inquiry) =>
            String(inquiry.id) === String(inquiryId)
              ? { ...inquiry, status }
              : inquiry
          )
        );

        return {
          success: true,
          message: data.message || 'Inquiry status updated.',
        };
      } catch (error) {
        console.error('Update inquiry status error:', error);

        return {
          success: false,
          message: error.message || 'Unable to update inquiry status.',
        };
      }
    },
    []
  );

  // CANCEL INQUIRY
  const cancelInquiry = useCallback(
    async (inquiryId) => {
      return updateInquiryStatus(inquiryId, 'Cancelled');
    },
    [updateInquiryStatus]
  );

  // DELETE INQUIRY (ADMIN ONLY)
  const deleteInquiry = useCallback(
    async (inquiryId) => {
      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        return {
          success: false,
          message: 'Please login again.',
        };
      }

      try {
        const response = await fetch(
          `${API_URL}/inquiries/${encodeURIComponent(inquiryId)}`,
          {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await readResponse(response);

        setInquiries((prev) =>
          prev.filter(
            (inquiry) => String(inquiry.id) !== String(inquiryId)
          )
        );

        return {
          success: true,
          message: data.message || 'Inquiry deleted successfully.',
        };
      } catch (error) {
        console.error('Delete inquiry error:', error);

        return {
          success: false,
          message: error.message || 'Unable to delete inquiry.',
        };
      }
    },
    []
  );

  // USER'S INQUIRIES
  const userInquiries = useMemo(() => {
    if (!user) return [];

    return inquiries.filter(
      (inquiry) =>
        String(inquiry.userId) === String(user.id) ||
        (inquiry.seekerEmail &&
          inquiry.seekerEmail.toLowerCase() ===
            (user.email || '').toLowerCase())
    );
  }, [user, inquiries]);

  // FAVORITES
  const favorites = favoriteIds;

  const favoriteStore = useMemo(() => {
    if (user?.role === 'admin') return adminFavoriteStore;
    if (!user?.id) return {};
    return { [user.id]: favoriteIds };
  }, [user?.id, user?.role, favoriteIds, adminFavoriteStore]);

  // REGISTER USER USING MYSQL
  const register = useCallback(
    async (userData) => {
      try {
        const response = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: userData.name.trim(),
            email: userData.email.trim().toLowerCase(),
            phone: userData.phone,
            city: userData.city || '',
            password: userData.password,
          }),
        });

        const data = await readResponse(response);

        sessionStorage.setItem('estatehub_token', data.token);

        const newUser = {
          ...data.user,
          joined: new Date().toLocaleDateString('en-IN', {
            month: 'short',
            year: 'numeric',
          }),
        };

        setUser(newUser);

        return {
          success: true,
          user: newUser,
        };
      } catch (error) {
        console.error('Registration error:', error);

        return {
          success: false,
          message: error.message || 'Unable to connect to the server.',
        };
      }
    },
    [setUser]
  );

  // LOGIN USER USING MYSQL
  const login = useCallback(
    async (email, password) => {
      try {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        });

        const data = await readResponse(response);

        sessionStorage.setItem('estatehub_token', data.token);

        const loggedInUser = {
          ...data.user,
          joined: data.user.joined || 'Member',
        };

        setUser(loggedInUser);

        return {
          success: true,
          user: loggedInUser,
        };
      } catch (error) {
        console.error('Login error:', error);

        return {
          success: false,
          message: error.message || 'Unable to connect to the server.',
        };
      }
    },
    [setUser]
  );

  // LOGOUT
  const logout = useCallback(() => {
    setUser(null);
    setFavoriteIds([]);
    setInquiries([]);
    setRegisteredUsers([]);
    setAdminFavoriteStore({});
    setRecentlyViewed(guestRecentlyViewed);
    sessionStorage.removeItem('estatehub_token');
  }, [setUser, guestRecentlyViewed]);

  // UPDATE PROFILE IN MYSQL
  const updateProfile = useCallback(async (updates) => {
    const token = sessionStorage.getItem('estatehub_token');
    if (!token) return { success: false, message: 'Please login again.' };
    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: updates.name?.trim(),
          email: updates.email?.trim().toLowerCase(),
          phone: updates.phone?.trim(),
          city: updates.city?.trim(),
        }),
      });
      const data = await readResponse(response);
      const updatedUser = {
        ...data.user,
        joined: user?.joined || 'Member',
      };
      setUser(updatedUser);
      setRegisteredUsers((prev) => prev.map((account) =>
        String(account.id) === String(updatedUser.id) ? updatedUser : account
      ));
      return { success: true, user: updatedUser, message: data.message };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, message: error.message || 'Unable to update profile.' };
    }
  }, [setUser, user?.joined]);

  // ADD OR REMOVE FAVORITE IN MYSQL
  const toggleFavorite = useCallback(
    async (propertyId) => {
      if (!user?.id) {
        return {
          success: false,
          message: 'Please login to save favorites.',
        };
      }

      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        return {
          success: false,
          message: 'Please login again.',
        };
      }

      const id = String(propertyId);
      const alreadyFavorite = favoriteIds.includes(id);

      try {
        const response = await fetch(
          alreadyFavorite
            ? `${API_URL}/favorites/${encodeURIComponent(id)}`
            : `${API_URL}/favorites`,
          {
            method: alreadyFavorite ? 'DELETE' : 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            ...(alreadyFavorite
              ? {}
              : {
                  body: JSON.stringify({
                    propertyId: id,
                  }),
                }),
          }
        );

        const data = await readResponse(response);

        setFavoriteIds((prev) =>
          alreadyFavorite
            ? prev.filter((item) => item !== id)
            : prev.includes(id)
              ? prev
              : [...prev, id]
        );

        if (user?.role === 'admin') {
          setAdminFavoriteStore((prev) => {
            const current = prev[user.id] || [];
            return {
              ...prev,
              [user.id]: alreadyFavorite
                ? current.filter((item) => item !== id)
                : current.includes(id) ? current : [...current, id],
            };
          });
        }

        return {
          success: true,
          message: data.message,
        };
      } catch (error) {
        console.error('Toggle favorite error:', error);

        return {
          success: false,
          message: error.message,
        };
      }
    },
    [user?.id, user?.role, favoriteIds]
  );

  // COMPARE PROPERTIES
  const toggleCompare = useCallback(
    (propertyId) => {
      setCompareIds((prev) =>
        prev.includes(propertyId)
          ? prev.filter((id) => id !== propertyId)
          : prev.length < 4
            ? [...prev, propertyId]
            : prev
      );
    },
    [setCompareIds]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
  }, [setCompareIds]);

  // ADD RECENTLY VIEWED PROPERTY
  const addRecentlyViewed = useCallback(
    async (propertyId) => {
      const id = String(propertyId);

      // GUEST: SAVE IN LOCAL STORAGE
      if (!user?.id) {
        setGuestRecentlyViewed((prev) => [
          id,
          ...prev.filter((item) => String(item) !== id),
        ].slice(0, 5));

        setRecentlyViewed((prev) => [
          id,
          ...prev.filter((item) => String(item) !== id),
        ].slice(0, 5));

        return { success: true };
      }

      // LOGGED-IN USER: SAVE IN MYSQL
      const token = sessionStorage.getItem('estatehub_token');

      if (!token) {
        return {
          success: false,
          message: 'Please login again.',
        };
      }

      try {
        const response = await fetch(`${API_URL}/recently-viewed`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            propertyId: id,
          }),
        });

        const data = await readResponse(response);

        setRecentlyViewed((prev) => [
          id,
          ...prev.filter((item) => item !== id),
        ].slice(0, 10));

        return {
          success: true,
          message: data.message,
        };
      } catch (error) {
        console.error('Add recently viewed error:', error);

        return {
          success: false,
          message: error.message,
        };
      }
    },
    [user?.id, setGuestRecentlyViewed]
  );

  // CONTEXT VALUE
  const value = useMemo(
    () => ({
      user,
      register,
      login,
      logout,
      updateProfile,
      registeredUsers,

      // Properties
      properties: approvedProperties,
      allProperties,
      propertiesLoading,
      propertiesError,
      addProperty,
      updateProperty,
      deleteProperty,
      approveProperty,
      rejectProperty,

      // Inquiries
      inquiries,
      inquiriesLoading,
      inquiriesError,
      userInquiries,
      submitInquiry,
      updateInquiryStatus,
      cancelInquiry,
      deleteInquiry,

      // User Activity
      favorites,
      favoriteStore,
      favoritesLoading,
      toggleFavorite,
      recentlyViewed,
      addRecentlyViewed,
      compareIds,
      toggleCompare,
      clearCompare,
    }),
    [
      user,
      register,
      login,
      logout,
      updateProfile,
      registeredUsers,

      approvedProperties,
      allProperties,
      propertiesLoading,
      propertiesError,
      addProperty,
      updateProperty,
      deleteProperty,
      approveProperty,
      rejectProperty,

      inquiries,
      inquiriesLoading,
      inquiriesError,
      userInquiries,
      submitInquiry,
      updateInquiryStatus,
      cancelInquiry,
      deleteInquiry,

      favorites,
      favoriteStore,
      favoritesLoading,
      toggleFavorite,
      recentlyViewed,
      addRecentlyViewed,
      compareIds,
      toggleCompare,
      clearCompare,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// CUSTOM HOOK
export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }

  return context;
}
