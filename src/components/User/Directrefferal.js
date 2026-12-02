
import React, { useEffect, useState } from "react";
import axios from "axios";

const Directrefferal = () => {
  const ROOT_URL = import.meta.env.VITE_LOCALHOST_URL;

  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(true);

  // December 2026 (IST)
  const startDate = new Date("2026-12-01T00:00:00+05:30");
  const endDate = new Date("2027-01-01T00:00:00+05:30");

  // Only these packages will be included
  const allowedPackages = [
    "Teacher Course",
    "Pro Master Course",
    "Master Course",
  ];

  // Current time
  const now = new Date();

  // Parse purchase date (DD/MM/YYYY, hh:mm:ss am/pm)
  const parsePurchaseDate = (date) => {
    if (!date) return null;

    const match = String(date).match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s*(\d{1,2}):(\d{2}):(\d{2})\s*(am|pm)$/i
    );

    if (match) {
      const [
        ,
        day,
        month,
        year,
        hour,
        minute,
        second,
        meridiem,
      ] = match;

      let hours = Number(hour);

      if (meridiem.toLowerCase() === "pm" && hours !== 12) {
        hours += 12;
      }

      if (meridiem.toLowerCase() === "am" && hours === 12) {
        hours = 0;
      }

      const parsed = new Date(
        Number(year),
        Number(month) - 1,
        Number(day),
        hours,
        Number(minute),
        Number(second)
      );

      // Validate actual date
      if (
        parsed.getFullYear() !== Number(year) ||
        parsed.getMonth() !== Number(month) - 1 ||
        parsed.getDate() !== Number(day)
      ) {
        return null;
      }

      return parsed;
    }

    // Support ISO date format also
    const parsed = new Date(date);

    return isNaN(parsed.getTime()) ? null : parsed;
  };

  // December date + future date validation
  const isDecemberDate = (date) => {
    const parsedDate = parsePurchaseDate(date);

    if (!parsedDate) return false;

    return (
      parsedDate >= startDate &&
      parsedDate < endDate &&
      parsedDate <= new Date()
    );
  };

  // Format purchase date
  const formatDate = (date) => {
    const parsedDate = parsePurchaseDate(date);

    if (!parsedDate) return "-";

    return parsedDate.toLocaleDateString("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);

      const res = await axios.get(`${ROOT_URL}/api/users/all`);

      if (!res.data.success) {
        setReport([]);
        return;
      }

      const allUsers = res.data.data || [];

      // User lookup by userId
      const userMap = new Map(
        allUsers.map((user) => [user.userId, user])
      );

      const finalReport = [];

      // Check every sponsor
      allUsers.forEach((sponsor) => {
        const referredIds = sponsor.referredIds || [];

        if (referredIds.length === 0) return;

        const purchaseDetails = [];
        const purchasedReferralIds = new Set();

        // Check direct referrals only
        referredIds.forEach((referralId) => {
          const referralUser = userMap.get(referralId);

          if (!referralUser) return;

          // CourseDetails can be object or array
          const courseDocs = Array.isArray(referralUser.courseDetails)
            ? referralUser.courseDetails
            : referralUser.courseDetails
            ? [referralUser.courseDetails]
            : [];

          let hasQualifyingPurchase = false;

          courseDocs.forEach((courseDoc) => {
            const purchases = Array.isArray(courseDoc.purchaseHistory)
              ? courseDoc.purchaseHistory
              : courseDoc.purchaseDate
              ? [courseDoc]
              : [];

            purchases.forEach((purchase) => {
              const purchaseDate =
                purchase.purchaseDate ||
                purchase.createdAt ||
                purchase.date;

              const packageName =
                purchase.packageName ||
                courseDoc.packageName ||
                "";

              // Allowed package check
              const isAllowedPackage =
                allowedPackages.includes(packageName);

              // Completed + December + Not Future + Allowed Package
              if (
                purchase.status === "completed" &&
                isDecemberDate(purchaseDate) &&
                isAllowedPackage
              ) {
                const parsedDate = parsePurchaseDate(purchaseDate);

                hasQualifyingPurchase = true;

                purchaseDetails.push({
                  date: formatDate(purchaseDate),
                  timestamp: parsedDate.getTime(),
                  courseName: packageName,
                });
              }
            });
          });

          // Count each referral only once
          if (hasQualifyingPurchase) {
            purchasedReferralIds.add(referralId);
          }
        });

        // Skip sponsor without qualifying purchases
        if (purchaseDetails.length === 0) return;

        // Sort by purchase date
        purchaseDetails.sort(
          (a, b) => a.timestamp - b.timestamp
        );

        finalReport.push({
          sponsorId: sponsor.userId,
          sponsorName: sponsor.name || "Unknown",
          purchaseCount: purchasedReferralIds.size,
          purchaseDetails,
        });
      });

      setReport(finalReport);
    } catch (error) {
      console.error("Error fetching referral report:", error);
      setReport([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="container-fluid">
      <h4 className="mb-3">
        TOUR & EVENT ACHIEVERS (Dec 2026)
      </h4>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-bordered table-striped">
            <thead>
              <tr>
                <th>Sl No.</th>
                <th>Direct Sponsor</th>
                <th>Sponsor ID</th>
                <th>Purchase Count</th>
                <th>Purchase Date & Course</th>
              </tr>
            </thead>

            <tbody>
              {report.length > 0 ? (
                report.map((item, index) => (
                  <tr key={item.sponsorId}>
                    <td>{index + 1}</td>

                    <td>{item.sponsorName}</td>

                    <td>{item.sponsorId}</td>

                    <td>{item.purchaseCount}</td>

                    <td>
                      {item.purchaseDetails.map((purchase, i) => (
                        <div key={i} className="mb-1">
                          <strong>{purchase.date}</strong>
                          {" - "}
                          {purchase.courseName}
                        </div>
                      ))}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center">
                    No qualifying purchases found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Directrefferal;
