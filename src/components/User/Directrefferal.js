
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

  // Purchase date check
  const isDecemberDate = (date) => {
    if (!date) return false;

    const parsedDate = new Date(date);

    return (
      !isNaN(parsedDate.getTime()) &&
      parsedDate >= startDate &&
      parsedDate < endDate
    );
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return date;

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

      // User lookup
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

        // Check direct referrals
        referredIds.forEach((referralId) => {
          const referralUser = userMap.get(referralId);

          if (!referralUser) return;

          // CourseDetails object or array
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
                purchase.courseName ||
                courseDoc.packageName ||
                courseDoc.courseName ||
                "";

              // Only allowed packages
              const isAllowedPackage =
                allowedPackages.includes(packageName);

              // Completed + December + allowed package
              if (
                purchase.status === "completed" &&
                isDecemberDate(purchaseDate) &&
                isAllowedPackage
              ) {
                hasQualifyingPurchase = true;

                purchaseDetails.push({
                  date: formatDate(purchaseDate),
                  timestamp: new Date(purchaseDate).getTime(),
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

        // No qualifying purchase = skip sponsor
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
