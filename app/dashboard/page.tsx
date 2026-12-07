
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./dashboard.module.css";

type Customer = {
  _id?: string;
  id?: string;
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  avatar?: string;
  profilePicture?: string;
  role?: string;
  createdAt?: string;
};

type Order = {
  _id?: string;
  id?: string;
  orderNumber?: string;
  total?: number;
  totalAmount?: number;
  grandTotal?: number;
  status?: string;
  paymentStatus?: string;
  createdAt?: string;
  items?: Array<{
    name?: string;
    title?: string;
    quantity?: number;
  }>;
};

type ApiResult = {
  user?: Customer;
  customer?: Customer;
  data?: any;
  orders?: Order[];
  items?: Order[];
  total?: number;
  totalOrders?: number;
  message?: string;
};

function taka(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getOrderAmount(order: Order) {
  return Number(
    order.totalAmount ?? order.grandTotal ?? order.total ?? 0
  );
}

function getOrderStatus(status?: string) {
  const value = (status || "Processing").toLowerCase();

  if (value.includes("deliver")) return "Delivered";
  if (value.includes("cancel")) return "Cancelled";
  if (value.includes("pending")) return "Pending";
  if (value.includes("process")) return "Processing";
  if (value.includes("ship")) return "Shipped";

  return status || "Processing";
}

function getStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case "delivered":
      return styles.statusDelivered;
    case "cancelled":
      return styles.statusCancelled;
    case "pending":
      return styles.statusPending;
    case "shipped":
      return styles.statusShipped;
    default:
      return styles.statusProcessing;
  }
}

function formatDate(date?: string) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }

  return parsed.toLocaleDateString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function CustomerDashboard() {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  // Load customer and order information
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [userResponse, orderResponse] = await Promise.all([
        fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/orders/my?limit=5", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      if (
        userResponse.status === 401 ||
        orderResponse.status === 401
      ) {
        router.replace("/sign-in");
        return;
      }

      if (!userResponse.ok) {
        throw new Error("Could not load your account information.");
      }

      const userData: ApiResult = await userResponse.json();

      const orderData: ApiResult = orderResponse.ok
        ? await orderResponse.json()
        : {};

      const possibleUser =
        userData.user ||
        userData.customer ||
        userData.data?.user ||
        userData.data?.customer ||
        userData.data;

      if (!possibleUser || typeof possibleUser !== "object") {
        throw new Error("Customer information was not found.");
      }

      const orderList = Array.isArray(orderData.orders)
        ? orderData.orders
        : Array.isArray(orderData.items)
          ? orderData.items
          : Array.isArray(orderData.data)
            ? orderData.data
            : [];

      setCustomer(possibleUser);
      setOrders(orderList);

      setTotalOrders(
        Number(
          orderData.totalOrders ??
          orderData.total ??
          orderList.length
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Dashboard statistics
  const stats = useMemo(() => {
    const delivered = orders.filter(
      (order) =>
        getOrderStatus(order.status) === "Delivered"
    ).length;

    const pending = orders.filter((order) =>
      ["Pending", "Processing"].includes(
        getOrderStatus(order.status)
      )
    ).length;

    const spent = orders
      .filter(
        (order) =>
          getOrderStatus(order.status) !== "Cancelled"
      )
      .reduce(
        (sum, order) => sum + getOrderAmount(order),
        0
      );

    return { delivered, pending, spent };
  }, [orders]);

  const displayName =
    customer?.name ||
    customer?.fullName ||
    "Customer";

  const avatar =
    customer?.avatar ||
    customer?.profilePicture ||
    "";

  // Logout
  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Redirect even if logout request fails.
    } finally {
      router.replace("/sign-in");
      router.refresh();
    }
  };

  // Loading screen
  if (loading) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loader} />
        <h2>Loading your dashboard</h2>
        <p>Please wait a moment...</p>
      </main>
    );
  }

  // Error screen
  if (error || !customer) {
    return (
      <main className={styles.errorScreen}>
        <div className={styles.errorCard}>
          <div className={styles.errorIcon}>!</div>

          <h2>Unable to load dashboard</h2>
          <p>
            {error || "Customer information is unavailable."}
          </p>

          <button
            className={styles.primaryButton}
            onClick={loadDashboard}
          >
            Try Again
          </button>

          <Link href="/" className={styles.backLink}>
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.dashboard}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>B</span>

          <span>
            BETTER LIFE
            <small>ZONE</small>
          </span>
        </Link>

        <div className={styles.sidebarLabel}>
          CUSTOMER MENU
        </div>

        <nav className={styles.navigation}>
          <Link
            href="/dashboard"
            className={styles.activeLink}
          >
            <span className={styles.navIcon}>▦</span>
            Dashboard
          </Link>

          <Link href="/orders" className={styles.navLink}>
            <span className={styles.navIcon}>▤</span>
            My Orders
          </Link>

          {/* Profile navigation */}
          <Link href="/profile" className={styles.navLink}>
            <span className={styles.navIcon}>♙</span>
            My Profile
          </Link>

          <Link href="/cart" className={styles.navLink}>
            <span className={styles.navIcon}>🛒</span>
            Shopping Cart
          </Link>

          <Link href="/products" className={styles.navLink}>
            <span className={styles.navIcon}>▧</span>
            Browse Products
          </Link>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.helpCard}>
            <div className={styles.helpIcon}>✦</div>

            <h3>Need Help?</h3>
            <p>Our support team is here for you.</p>

            <Link href="/contact">
              Contact Support →
            </Link>
          </div>

          <button
            className={styles.logoutButton}
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <span>↪</span>
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <section className={styles.mainContent}>
        <header className={styles.topbar}>
          <div>
            <p className={styles.breadcrumb}>
              Pages / Dashboard
            </p>

            <h1>My Dashboard</h1>
          </div>

          <div className={styles.topbarRight}>
            <Link href="/cart" className={styles.cartButton}>
              🛒 <span>My Cart</span>
            </Link>

            {/* Click profile to open profile update page */}
            <Link
              href="/profile"
              className={styles.profileButton}
            >
              {avatar ? (
                <img
                  src={avatar}
                  alt="Profile"
                  className={styles.avatar}
                />
              ) : (
                <span className={styles.avatar}>
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}

              <span className={styles.profileText}>
                <strong>{displayName}</strong>
                <small>Customer Account</small>
              </span>
            </Link>
          </div>
        </header>

        <div className={styles.content}>
          {/* Welcome section */}
          <section className={styles.welcomeCard}>
            <div className={styles.welcomeText}>
              <span className={styles.welcomeTag}>
                CUSTOMER OVERVIEW
              </span>

              <h2>Welcome back, {displayName}!</h2>

              <p>
                Manage your orders, track your purchases and enjoy
                shopping with Better Life Zone.
              </p>

              <Link
                href="/"
                className={styles.shopButton}
              >
                Start Shopping <span>→</span>
              </Link>
            </div>

            <div className={styles.welcomeIllustration}>
              <span>🛍️</span>
            </div>
          </section>

          {/* Statistics */}
          <section className={styles.statsGrid}>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}>
                ▤
              </div>

              <div>
                <p>Total Orders</p>
                <h2>{totalOrders}</h2>
                <small>All your orders</small>
              </div>
            </article>

            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
                ◷
              </div>

              <div>
                <p>Pending Orders</p>
                <h2>{stats.pending}</h2>
                <small>Waiting for completion</small>
              </div>
            </article>

            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.greenIcon}`}>
                ✓
              </div>

              <div>
                <p>Delivered Orders</p>
                <h2>{stats.delivered}</h2>
                <small>Successfully delivered</small>
              </div>
            </article>

            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.purpleIcon}`}>
                ৳
              </div>

              <div>
                <p>Recent Spending</p>
                <h2>{taka(stats.spent)}</h2>
                <small>Based on loaded orders</small>
              </div>
            </article>
          </section>

          {/* Recent orders */}
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <span className={styles.sectionEyebrow}>
                  YOUR PURCHASES
                </span>

                <h2>Recent Orders</h2>
                <p>
                  Check the latest updates on your purchases.
                </p>
              </div>

              <Link
                href="/orders"
                className={styles.viewAllButton}
              >
                View All Orders →
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>🛍️</div>

                <h3>No orders yet</h3>

                <p>
                  Your orders will appear here after your first purchase.
                </p>

                <Link
                  href="/products"
                  className={styles.primaryButton}
                >
                  Explore Products
                </Link>
              </div>
            ) : (
              <div className={styles.orderTable}>
                <div className={styles.orderTableHead}>
                  <span>ORDER</span>
                  <span>DATE</span>
                  <span>AMOUNT</span>
                  <span>STATUS</span>
                </div>

                {orders.map((order, index) => {
                  const status = getOrderStatus(order.status);

                  const orderId =
                    order.orderNumber ||
                    order._id ||
                    order.id ||
                    `Order ${index + 1}`;

                  return (
                    <div
                      className={styles.orderRow}
                      key={order._id || order.id || index}
                    >
                      <div className={styles.orderNumber}>
                        <strong>
                          #{String(orderId).slice(-10)}
                        </strong>

                        <small>
                          {order.items?.length || 0} product(s)
                        </small>
                      </div>

                      <div className={styles.orderDate}>
                        {formatDate(order.createdAt)}
                      </div>

                      <div className={styles.orderAmount}>
                        {taka(getOrderAmount(order))}
                      </div>

                      <div>
                        <span
                          className={`${styles.statusBadge} ${getStatusClass(status)}`}
                        >
                          {status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Bottom sections */}
          <div className={styles.bottomGrid}>
            {/* My profile */}
            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <span className={styles.sectionEyebrow}>
                    ACCOUNT
                  </span>

                  <h2>My Profile</h2>
                </div>

                {/* Edit profile button */}
                <Link
                  href="/profile"
                  className={styles.viewAllButton}
                >
                  Edit →
                </Link>
              </div>

              <div className={styles.profileInfo}>
                <div className={styles.profileIdentity}>
                  {avatar ? (
                    <img
                      src={avatar}
                      alt="Profile"
                      className={styles.largeAvatar}
                    />
                  ) : (
                    <div className={styles.largeAvatar}>
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div>
                    <h3>{displayName}</h3>
                    <p>Customer Account</p>
                  </div>
                </div>

                <div className={styles.profileDetails}>
                  <div>
                    <span>Email Address</span>
                    <strong>
                      {customer.email || "Not added"}
                    </strong>
                  </div>

                  <div>
                    <span>Phone Number</span>
                    <strong>
                      {customer.phone || "Not added"}
                    </strong>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick actions */}
            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <span className={styles.sectionEyebrow}>
                    QUICK ACCESS
                  </span>

                  <h2>Quick Actions</h2>
                </div>
              </div>

              <div className={styles.quickActions}>
                <Link
                  href="/products"
                  className={styles.actionCard}
                >
                  <span className={styles.actionIcon}>🛍️</span>

                  <span>
                    <strong>Shop Products</strong>
                    <small>Explore our collection</small>
                  </span>

                  <b>→</b>
                </Link>

                <Link
                  href="/orders"
                  className={styles.actionCard}
                >
                  <span className={styles.actionIcon}>📦</span>

                  <span>
                    <strong>Track Orders</strong>
                    <small>Check order updates</small>
                  </span>

                  <b>→</b>
                </Link>

                {/* Update profile button */}
                <Link
                  href="/profile"
                  className={styles.actionCard}
                >
                  <span className={styles.actionIcon}>👤</span>

                  <span>
                    <strong>Update Profile</strong>
                    <small>Manage your account</small>
                  </span>

                  <b>→</b>
                </Link>
              </div>
            </section>
          </div>

          <footer className={styles.footer}>
            © {new Date().getFullYear()} Better Life Zone.
            All rights reserved.
          </footer>
        </div>
      </section>
    </main>
  );
}
