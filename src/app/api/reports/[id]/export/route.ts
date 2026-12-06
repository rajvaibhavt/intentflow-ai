
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ReportData = {
  title?: string;
  reportType?: string;
  format?: string;
  generatedAt?: string;
  dateRange?: {
    startDate?: string;
    endDate?: string;
  };
  summary?: {
    totalOrders?: number;
    totalFailedPayments?: number;
    ordersByStatus?: Record<string, number>;
    failuresByReason?: Record<string, number>;
  };
};

function escapeCsv(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function createCsvRows(report: ReportData): string[][] {
  const rows: string[][] = [
    ["Business Report"],
    ["Report Title", report.title ?? "Business Report"],
    ["Report Type", report.reportType ?? "operations"],
    [
      "Report Period",
      `${report.dateRange?.startDate ?? "N/A"} to ${report.dateRange?.endDate ?? "N/A"}`,
    ],
    ["Generated At", report.generatedAt ?? "N/A"],
    [],
    ["Metric", "Value"],
  ];

  const summary = report.summary;

  if (!summary) {
    return rows;
  }

  if (summary.totalOrders !== undefined) {
    rows.push(["Total Orders", String(summary.totalOrders)]);
  }

  if (summary.ordersByStatus) {
    rows.push(["", ""]);
    rows.push(["Order Status", "Count"]);

    for (const [status, count] of Object.entries(
      summary.ordersByStatus,
    )) {
      rows.push([
        status.replace(/_/g, " ").replace(/\b\w/g, (char) =>
          char.toUpperCase(),
        ),
        String(count),
      ]);
    }
  }

  if (summary.totalFailedPayments !== undefined) {
    rows.push([
      "Total Failed Payments",
      String(summary.totalFailedPayments),
    ]);
  }

  if (summary.failuresByReason) {
    rows.push(["", ""]);
    rows.push(["Failure Reason", "Count"]);

    for (const [reason, count] of Object.entries(
      summary.failuresByReason,
    )) {
      rows.push([reason, String(count)]);
    }
  }

  return rows;
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return NextResponse.json(
        { error: "Invalid report ID." },
        { status: 400 },
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to export reports." },
        { status: 401 },
      );
    }

    const { data: savedReport, error } = await supabase
      .from("generated_reports")
      .select("id, title, report_data")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Report export failed:", error);

      return NextResponse.json(
        { error: "Unable to retrieve the report." },
        { status: 500 },
      );
    }

    if (!savedReport) {
      return NextResponse.json(
        { error: "Report not found." },
        { status: 404 },
      );
    }

    const report = savedReport.report_data as ReportData;

    if (
      typeof report !== "object" ||
      report === null ||
      Array.isArray(report)
    ) {
      return NextResponse.json(
        { error: "Invalid report data." },
        { status: 422 },
      );
    }

    const csv = createCsvRows(report)
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const filename = `${savedReport.title
      .replace(/[^a-z0-9-_]/gi, "_")
      .toLowerCase()}.csv`;

    return new Response(`\uFEFF${csv}`, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Report export error:", error);

    return NextResponse.json(
      { error: "Something went wrong while exporting the report." },
      { status: 500 },
    );
  }
}
