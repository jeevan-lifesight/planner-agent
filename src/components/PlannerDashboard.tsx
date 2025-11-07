"use client";

export function PlannerDashboard() {
  const plans = [
    {
      name: "Q4 Marketing Campaign",
      model: "Marketing Mix Model v2",
      scenarios: 1,
      periods: ["Quarter"],
      createdOn: "Sep 15, 2025",
      featured: true,
    },
    {
      name: "Holiday Season Budget Plan",
      model: "E-commerce Revenue Model v1",
      scenarios: 1,
      periods: ["Quarter"],
      createdOn: "Sep 08, 2025",
    },
    {
      name: "Monthly Performance Optimization",
      model: "Digital Marketing Model",
      scenarios: 1,
      periods: ["Month"],
      createdOn: "Sep 02, 2025",
    },
    {
      name: "Multi-Channel Attribution Analysis",
      model: "Advanced Attribution Model v3",
      scenarios: 3,
      periods: ["Month", "Two Months", "Nine Months"],
      createdOn: "Sep 17, 2025",
    },
    {
      name: "Brand Awareness Campaign",
      model: "Brand Impact Model v2",
      scenarios: 1,
      periods: ["Month"],
      createdOn: "Sep 15, 2025",
    },
  ];

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Planner</h1>
      </div>

      <div className="rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Model Name</th>
              <th className="px-6 py-3">Scenarios</th>
              <th className="px-6 py-3">Forecast Period(s)</th>
              <th className="px-6 py-3">Created On</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 text-sm">
            {plans.map((p, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {p.featured && <span title="Featured" className="text-amber-500">★</span>}
                    <span className="font-medium text-gray-900">{p.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-700">{p.model}</td>
                <td className="px-6 py-4 text-gray-700">{p.scenarios}</td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-2">
                    {p.periods.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 rounded-full text-xs bg-purple-100 text-purple-700 border border-purple-200">
                        {tag}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-700">{p.createdOn}</td>
                <td className="px-6 py-4 text-right">
                  <button className="p-2 rounded-md hover:bg-gray-100 text-gray-500" aria-label="More">···</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

