"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./profile.module.css";

type Customer = {
  _id?: string;
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  avatar?: string;
  profilePicture?: string;
  avatarUrl?: string;
  profileImage?: string;
};

type ApiResponse = {
  user?: Customer;
  customer?: Customer;
  data?: Customer | { user?: Customer; customer?: Customer };
  message?: string;
};

export default function ProfilePage() {
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPicture, setUploadingPicture] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [customer, setCustomer] = useState<Customer | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
  });

  // Get the customer object from different API response formats.
  const getUser = (result: ApiResponse): Customer | null => {
    const data = result.data;

    const user =
      result.user ||
      result.customer ||
      (data && "user" in data ? data.user : undefined) ||
      (data && "customer" in data ? data.customer : undefined) ||
      data;

    return user && typeof user === "object" ? (user as Customer) : null;
  };

  // Load profile information.
  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load your profile.");
      }

      const result: ApiResponse = await response.json();
      const user = getUser(result);

      if (!user) {
        throw new Error("Your account information was not found.");
      }

      setCustomer(user);

      setForm({
        name: user.name || user.fullName || "",
        phone: user.phone || "",
        address: user.address || "",
        city: user.city || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Update form fields.
  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // Select profile picture.
  const handlePictureSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setPreviewImage(URL.createObjectURL(file));

    setError("");
    setSuccess("");
  };

  // Upload profile picture.
  const handlePictureUpload = async () => {
    if (!selectedFile) {
      setError("Please select a picture first.");
      return;
    }

    setUploadingPicture(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      formData.append("profileImage", selectedFile);

      const response = await fetch("/api/auth/profile/photo", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const result: ApiResponse = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Could not upload your profile picture.",
        );
      }

      const updatedUser = getUser(result);

      if (updatedUser) {
        setCustomer((previous) => ({
          ...previous,
          ...updatedUser,
        }));
      } else {
        // Reload profile if API returns no user object.
        const refreshed = await fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (refreshed.ok) {
          const refreshedData: ApiResponse = await refreshed.json();

          const refreshedUser = getUser(refreshedData);

          if (refreshedUser) {
            setCustomer(refreshedUser);
          }
        }
      }

      setSelectedFile(null);
      setPreviewImage("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccess("Profile picture updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Picture upload failed.");
    } finally {
      setUploadingPicture(false);
    }
  };

  // Cancel selected picture.
  const handlePictureCancel = () => {
    setSelectedFile(null);
    setPreviewImage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setError("");
    setSuccess("");
  };

  // Reset form changes.
  const handleCancel = () => {
    if (!customer) return;

    setForm({
      name: customer.name || customer.fullName || "",
      phone: customer.phone || "",
      address: customer.address || "",
      city: customer.city || "",
    });

    setError("");
    setSuccess("");
  };

  // Save profile information.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!form.phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
        }),
      });

      const result: ApiResponse = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Could not update your profile.");
      }

      const updatedUser = getUser(result);

      if (updatedUser) {
        setCustomer((previous) => ({
          ...previous,
          ...updatedUser,
        }));

        setForm({
          name: updatedUser.name || updatedUser.fullName || "",
          phone: updatedUser.phone || "",
          address: updatedUser.address || "",
          city: updatedUser.city || "",
        });
      } else {
        setCustomer((previous) =>
          previous
            ? {
                ...previous,
                name: form.name.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                city: form.city.trim(),
              }
            : previous,
        );
      }

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Profile update failed.");
    } finally {
      setSaving(false);
    }
  };

  // Loading screen.
  if (loading) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loader} />
        <h2>Loading your profile...</h2>
        <p>Please wait a moment.</p>
      </main>
    );
  }

  // Profile unavailable.
  if (!customer) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.messageCard}>
          <h2>Profile unavailable</h2>

          <p>{error || "We could not find your account."}</p>

          <button onClick={loadProfile} className={styles.primaryButton}>
            Try Again
          </button>

          <Link href="/dashboard">Back to Dashboard</Link>
        </div>
      </main>
    );
  }

  const displayName = customer.name || customer.fullName || "Customer";

  const avatar =
    customer.avatar ||
    customer.profilePicture ||
    customer.avatarUrl ||
    customer.profileImage ||
    "";

  return (
    <main className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandIcon}>B</span>

          <span>
            BETTER LIFE
            <small>ZONE</small>
          </span>
        </Link>

        <Link href="/dashboard" className={styles.backButton}>
          ← Back to Dashboard
        </Link>
      </header>

      <div className={styles.container}>
        {/* Page heading */}
        <div className={styles.pageHeading}>
          <div>
            <div className={styles.breadcrumb}>
              <Link href="/dashboard">Dashboard</Link>

              <span>/</span>
              <span>My Profile</span>
            </div>

            <h1>Personal Information</h1>

            <p>View and update your Better Life Zone account details.</p>
          </div>

          <div className={styles.headingIcon}>♙</div>
        </div>

        <div className={styles.layout}>
          {/* Profile summary */}
          <aside className={styles.profileCard}>
            <div className={styles.profileCover} />

            {/* Profile picture */}
            <div className={styles.avatarWrap}>
              {previewImage || avatar ? (
                <img
                  src={previewImage || avatar}
                  alt="Profile"
                  className={styles.avatar}
                />
              ) : (
                <div className={styles.avatar}>
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePictureSelect}
                hidden
              />

              <button
                type="button"
                className={styles.changePictureButton}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPicture}
              >
                ✎ Change Picture
              </button>

              {selectedFile && (
                <div className={styles.pictureUploadActions}>
                  <button
                    type="button"
                    onClick={handlePictureUpload}
                    disabled={uploadingPicture}
                    className={styles.uploadPictureButton}
                  >
                    {uploadingPicture ? "Uploading..." : "Upload Picture"}
                  </button>

                  <button
                    type="button"
                    onClick={handlePictureCancel}
                    disabled={uploadingPicture}
                    className={styles.cancelPictureButton}
                  >
                    Cancel
                  </button>
                </div>
              )}

              <small className={styles.pictureHint}>
                JPG, PNG or WEBP · Maximum 5 MB
              </small>
            </div>

            <div className={styles.profileSummary}>
              <h2>{displayName}</h2>

              <p>{customer.email || "Email not available"}</p>

              <span className={styles.customerBadge}>✓ Customer Account</span>
            </div>

            <div className={styles.summaryDivider} />

            <div className={styles.summaryItem}>
              <span>Full Name</span>
              <strong>{displayName}</strong>
            </div>

            <div className={styles.summaryItem}>
              <span>Phone Number</span>
              <strong>{customer.phone || "Not added"}</strong>
            </div>

            <div className={styles.summaryItem}>
              <span>Email Address</span>
              <strong>{customer.email || "Not added"}</strong>
            </div>

            <div className={styles.summaryTip}>
              <span>🔒</span>
              Your personal information is private and secure.
            </div>
          </aside>

          {/* Edit form */}
          <section className={styles.formCard}>
            <div className={styles.formHeading}>
              <div>
                <span className={styles.eyebrow}>ACCOUNT SETTINGS</span>

                <h2>Edit Your Profile</h2>

                <p>Keep your information correct and up to date.</p>
              </div>

              <span className={styles.editIcon}>✎</span>
            </div>

            {/* Messages */}
            {error && (
              <div className={styles.alertError} role="alert">
                <span>!</span> {error}
              </div>
            )}

            {success && (
              <div className={styles.alertSuccess} role="status">
                <span>✓</span> {success}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Basic information */}
              <div className={styles.formSectionTitle}>
                <span>01</span>
                Basic Information
              </div>

              <div className={styles.formGrid}>
                <label className={styles.field}>
                  <span>
                    Full Name <b>*</b>
                  </span>

                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                    maxLength={100}
                  />
                </label>

                <label className={styles.field}>
                  <span>Email Address</span>

                  <input
                    type="email"
                    value={customer.email || ""}
                    readOnly
                    disabled
                  />

                  <small>Email cannot be changed here.</small>
                </label>

                <label className={styles.field}>
                  <span>
                    Phone Number <b>*</b>
                  </span>

                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter your phone number"
                    autoComplete="tel"
                    required
                    maxLength={20}
                  />
                </label>

                <label className={styles.field}>
                  <span>City</span>

                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter your city"
                    autoComplete="address-level2"
                    maxLength={100}
                  />
                </label>
              </div>

              {/* Address */}
              <div className={styles.formSectionTitle}>
                <span>02</span>
                Address Information
              </div>

              <label className={styles.field}>
                <span>Full Address</span>

                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="House, road, area and other address details"
                  rows={4}
                  autoComplete="street-address"
                  maxLength={500}
                />
              </label>

              {/* Buttons */}
              <div className={styles.formFooter}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Reset Changes
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}

                  {!saving && <span>→</span>}
                </button>
              </div>
            </form>
          </section>
        </div>

        <footer className={styles.footer}>
          © {new Date().getFullYear()} Better Life Zone. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
