export const products = [
  {
    "slug": "orderflow",
    "name": "OrderFlow",
    "group": "Commerce",
    "title": "Purchase orders",
    "description": "Capture multi-line purchase orders, flag mismatches and approve checked totals.",
    "audience": "Purchasing and operations teams",
    "steps": [
      "Capture order",
      "Check quantities and prices",
      "Approve and export"
    ],
    "capabilities": [
      "Add, edit and remove line items using the order table. Compare submitted and expected unit prices, correct issues before approval, and print the order."
    ],
    "integration": "ERP, PDF/OCR and incoming email require connectors.",
    "metrics": [
      {
        "label": "Order total ₹",
        "value": "18500.0"
      },
      {
        "label": "Lines",
        "value": "2"
      },
      {
        "label": "Issues",
        "value": "0"
      }
    ],
    "status": "Draft"
  },
  {
    "slug": "quoteflow",
    "name": "QuoteFlow",
    "group": "Commerce",
    "title": "Quotations",
    "description": "Build multi-item, tax-aware quotations and print a customer-ready document.",
    "audience": "Sales and commercial teams",
    "steps": [
      "Enter items",
      "Calculate totals",
      "Print quotation"
    ],
    "capabilities": [
      "Add multiple lines, review calculated totals and print as PDF using the browser. Tax rates are user-supplied; not tax advice."
    ],
    "integration": "Email delivery, electronic acceptance and statutory invoicing require separate configuration.",
    "metrics": [
      {
        "label": "Subtotal ₹",
        "value": "14050.0"
      },
      {
        "label": "Discount ₹",
        "value": "702.5"
      },
      {
        "label": "Tax ₹",
        "value": "2402.55"
      }
    ],
    "status": "Draft"
  },
  {
    "slug": "payflow",
    "name": "PayFlow",
    "group": "Commerce",
    "title": "Receivables",
    "description": "Track invoice balances, part payments, overdue accounts and customer reminders.",
    "audience": "Finance and accounts teams",
    "steps": [
      "Record invoice",
      "Log receipts",
      "Review balance"
    ],
    "capabilities": [
      "Record every receipt on its own line. The remaining balance and current overdue days are calculated from entered records."
    ],
    "integration": "Bank sync, real payment collection and automated reminders not connected.",
    "metrics": [
      {
        "label": "Invoice ₹",
        "value": "25000.0"
      },
      {
        "label": "Received ₹",
        "value": "10000.0"
      },
      {
        "label": "Balance ₹",
        "value": "15000.0"
      }
    ],
    "status": "Open"
  },
  {
    "slug": "procureflow",
    "name": "ProcureFlow",
    "group": "Commerce",
    "title": "Supplier comparisons",
    "description": "Compare landed costs, freight and lead times across supplier quotations.",
    "audience": "Purchasing and sourcing teams",
    "steps": [
      "Collect offers",
      "Compare landed costs",
      "Select supplier"
    ],
    "capabilities": [
      "Compare each supplier on landed cost and delivery. Choose after checking quality, terms and other factors."
    ],
    "integration": "No supplier website scraping or automatic purchase orders.",
    "metrics": [
      {
        "label": "Lowest landed cost ₹",
        "value": "62000.0"
      },
      {
        "label": "Suppliers",
        "value": "3"
      },
      {
        "label": "Fastest delivery days",
        "value": "2.0"
      }
    ],
    "status": "Open"
  },
  {
    "slug": "leadflow",
    "name": "LeadFlow",
    "group": "Customers",
    "title": "Lead pipeline",
    "description": "Capture enquiries, assign an owner, score urgency and manage a sales pipeline.",
    "audience": "Sales and enquiry management teams",
    "steps": [
      "Capture prospect",
      "Qualify and assign",
      "Track sales stage"
    ],
    "capabilities": [
      "Filter the pipeline by stage, prioritize follow-up dates and only contact eligible recipients."
    ],
    "integration": "CRM sync and website intake not connected.",
    "metrics": [
      {
        "label": "Priority score /100",
        "value": "85"
      },
      {
        "label": "Next action",
        "value": "Sample date / time"
      }
    ],
    "status": "New"
  },
  {
    "slug": "followflow",
    "name": "FollowFlow",
    "group": "Customers",
    "title": "Follow-up queue",
    "description": "Manage follow-up dates, consent and next actions with draft reminders.",
    "audience": "Sales and customer success teams",
    "steps": [
      "Check permission",
      "Calculate due date",
      "Prepare follow-up"
    ],
    "capabilities": [
      "The due date follows the last contact. Replied, opted-out or non-permitted contacts are suppressed. Copy drafts for manual review."
    ],
    "integration": "Automated email and scheduler not connected.",
    "metrics": [
      {
        "label": "Due date",
        "value": "Sample date / time"
      },
      {
        "label": "Due now",
        "value": "Sample date / time"
      }
    ],
    "status": "Pending"
  },
  {
    "slug": "reviewflow",
    "name": "ReviewFlow",
    "group": "Customers",
    "title": "Feedback requests",
    "description": "Track completed jobs and request neutral feedback only with permission.",
    "audience": "Customer experience teams",
    "steps": [
      "Confirm completion",
      "Draft neutral request",
      "Record feedback"
    ],
    "capabilities": [
      "Track requests and feedback without selective review gating. Copy a neutral request only when eligible."
    ],
    "integration": "Public review platform links and automatic outreach not connected.",
    "metrics": [
      {
        "label": "Service complete",
        "value": "Yes"
      },
      {
        "label": "Rating",
        "value": "Not recorded"
      }
    ],
    "status": "Pending"
  },
  {
    "slug": "retainflow",
    "name": "RetainFlow",
    "group": "Customers",
    "title": "Customer retention",
    "description": "Identify inactive customers using configurable thresholds and consent.",
    "audience": "Customer relationship teams",
    "steps": [
      "Check last purchase",
      "Review eligibility",
      "Prepare reactivation"
    ],
    "capabilities": [
      "Find inactive customers, review consent and manually copy an appropriate draft."
    ],
    "integration": "No automated bulk campaigns or CRM synchronization.",
    "metrics": [
      {
        "label": "Inactive days",
        "value": "120"
      },
      {
        "label": "Segment",
        "value": "Returning customers"
      }
    ],
    "status": "Review"
  },
  {
    "slug": "connectflow",
    "name": "ConnectFlow",
    "group": "Customers",
    "title": "WhatsApp workspace",
    "description": "Prepare opted-in conversations, check phone formats and open WhatsApp manually.",
    "audience": "Customer-facing teams",
    "steps": [
      "Check opt-in",
      "Write message",
      "Review manual delivery"
    ],
    "capabilities": [
      "Only when opt-in is Yes does the app offer a manual WhatsApp conversation link. Review the destination and message before sending."
    ],
    "integration": "No WhatsApp Business API, automatic send or delivery tracking.",
    "metrics": [
      {
        "label": "Opt-in",
        "value": "No"
      },
      {
        "label": "Contact",
        "value": "Demo contact"
      }
    ],
    "status": "Draft"
  },
  {
    "slug": "chatflow",
    "name": "ChatFlow",
    "group": "Customers",
    "title": "Knowledge base & support",
    "description": "Maintain approved FAQ entries and use their actual text to answer support tickets.",
    "audience": "Support and knowledge management teams",
    "steps": [
      "Maintain FAQs",
      "Match question",
      "Escalate when uncertain"
    ],
    "capabilities": [
      "Create FAQ records, approve them, and look up an answer using the ticket question. Mark unmatched tickets as Escalated for manual follow-up."
    ],
    "integration": "Rule-based knowledge lookup, no LLM or public chatbot endpoint.",
    "metrics": [
      {
        "label": "Record type",
        "value": "FAQ"
      },
      {
        "label": "Owner",
        "value": "Support"
      }
    ],
    "status": "Open"
  },
  {
    "slug": "bookflow",
    "name": "BookFlow",
    "group": "Operations",
    "title": "Appointments",
    "description": "Create reservations and prevent overlapping resource bookings.",
    "audience": "Teams that manage appointments",
    "steps": [
      "Choose resource",
      "Check availability",
      "Confirm booking"
    ],
    "capabilities": [
      "Filter bookings by date or open the upcoming bookings list. A reservation conflicts if the same resource already occupies overlapping time."
    ],
    "integration": "No external calendar sync or automated reminders.",
    "metrics": [
      {
        "label": "Date",
        "value": "Sample date / time"
      },
      {
        "label": "Start",
        "value": "10:00"
      },
      {
        "label": "End",
        "value": "10:30"
      }
    ],
    "status": "Scheduled"
  },
  {
    "slug": "stockflow",
    "name": "StockFlow",
    "group": "Operations",
    "title": "Inventory",
    "description": "Track stock with movement history, reserved units and reorder quantities.",
    "audience": "Teams that manage stock",
    "steps": [
      "Record movements",
      "Check available stock",
      "Review replenishment"
    ],
    "capabilities": [
      "Append stock movements to preserve inventory history. A low available balance produces a reorder recommendation."
    ],
    "integration": "No live ERP, barcode scanner or supplier orders.",
    "metrics": [
      {
        "label": "On hand",
        "value": "80.0"
      },
      {
        "label": "Reserved",
        "value": "25.0"
      },
      {
        "label": "Available",
        "value": "55.0"
      }
    ],
    "status": "Active"
  },
  {
    "slug": "insightflow",
    "name": "InsightFlow",
    "group": "Operations",
    "title": "Business reports",
    "description": "Create period reports from verified business figures with trend and margin calculations.",
    "audience": "Business owners and reporting teams",
    "steps": [
      "Enter period data",
      "Calculate metrics",
      "Review report"
    ],
    "capabilities": [
      "Enter reconciled figures, compare periods and print a management summary. Dashboard totals use actual saved records."
    ],
    "integration": "Accounting data connectors and automated report delivery not connected.",
    "metrics": [
      {
        "label": "Sales ₹",
        "value": "125000.0"
      },
      {
        "label": "Contribution ₹",
        "value": "42000.0"
      },
      {
        "label": "Margin %",
        "value": "33.6"
      }
    ],
    "status": "Draft"
  },
  {
    "slug": "teamflow",
    "name": "TeamFlow",
    "group": "Operations",
    "title": "Shift roster",
    "description": "Schedule staff shifts and detect overlapping assignments.",
    "audience": "Teams that schedule staff",
    "steps": [
      "Enter shift",
      "Check conflicts",
      "Confirm roster"
    ],
    "capabilities": [
      "Use same-day shifts. The same staff member cannot have overlapping active shifts."
    ],
    "integration": "No payroll, attendance devices or HR compliance integration.",
    "metrics": [
      {
        "label": "Date",
        "value": "Sample date / time"
      },
      {
        "label": "Start",
        "value": "09:00"
      },
      {
        "label": "End",
        "value": "17:00"
      }
    ],
    "status": "Scheduled"
  },
  {
    "slug": "webcare",
    "name": "WebCare",
    "group": "Operations",
    "title": "Website service desk",
    "description": "Track websites, manual uptime checks and actionable incident tickets.",
    "audience": "Website and digital operations teams",
    "steps": [
      "Record observation",
      "Classify incident",
      "Assign follow-up"
    ],
    "capabilities": [
      "Record a genuine check result, open the website in your browser and triage incident severity."
    ],
    "integration": "No continuous monitoring, network probe or automatic website repair.",
    "metrics": [
      {
        "label": "HTTP status",
        "value": "503"
      },
      {
        "label": "Latency ms",
        "value": "2100.0"
      },
      {
        "label": "Severity",
        "value": "Critical"
      }
    ],
    "status": "Open"
  },
  {
    "slug": "socialflow",
    "name": "SocialFlow",
    "group": "Marketing",
    "title": "Content calendar",
    "description": "Plan posts, maintain approvals and record manually verified publication.",
    "audience": "Marketing and communications teams",
    "steps": [
      "Plan content",
      "Review and approve",
      "Log publication"
    ],
    "capabilities": [
      "Use calendar, copy captions and record actual publication links. Approval does not publish anything."
    ],
    "integration": "No automated social posting or analytics integration.",
    "metrics": [
      {
        "label": "Channel",
        "value": "Instagram"
      },
      {
        "label": "Time slot",
        "value": "Sample date / time"
      }
    ],
    "status": "Draft"
  },
  {
    "slug": "voiceflow",
    "name": "VoiceFlow",
    "group": "Operations",
    "title": "Call desk",
    "description": "Capture call notes, assign callbacks and track missed-call resolution.",
    "audience": "Teams that manage incoming calls",
    "steps": [
      "Record call",
      "Prioritize callback",
      "Track resolution"
    ],
    "capabilities": [
      "Create a triage record and prioritize urgent callbacks. Log the actual callback outcome manually."
    ],
    "integration": "No phone connection, audio recording, speech recognition or live voice agent.",
    "metrics": [
      {
        "label": "Urgency",
        "value": "Normal"
      },
      {
        "label": "Callback due",
        "value": "Sample date / time"
      },
      {
        "label": "Owner",
        "value": "Support"
      }
    ],
    "status": "New"
  },

  {
    "slug": "billingflow",
    "name": "BillingFlow",
    "group": "Commerce",
    "title": "Invoices & billing",
    "description": "Create itemised invoices, calculate tax and discounts, and print customer-ready billing documents.",
    "audience": "Finance, sales and service teams",
    "steps": [
      "Enter billing details",
      "Calculate item totals and tax",
      "Save and print invoice"
    ],
    "capabilities": [
      "Itemised billing documents with unique reference numbers, currencies, discounts, tax totals and printable invoices.",
      "Save, edit and export records. Manually track invoice status; PayFlow remains available for receipt tracking."
    ],
    "integration": "General invoice drafting only. Statutory e-invoicing, tax filing, payment collection and country-specific compliance are not integrated.",
    "metrics": [
      {
        "label": "Subtotal",
        "value": "₹12,000"
      },
      {
        "label": "Tax",
        "value": "₹2,052"
      },
      {
        "label": "Total",
        "value": "₹13,452"
      }
    ],
    "status": "Draft"
  },
  {
    "slug": "expenseflow",
    "name": "ExpenseFlow",
    "group": "Commerce",
    "title": "Expenses & reimbursement",
    "description": "Record business expenses, track receipt references, and manage reimbursement requests and approval status.",
    "audience": "Finance and operations teams",
    "steps": [
      "Record the expense",
      "Verify reimbursement",
      "Track approval and settlement"
    ],
    "capabilities": [
      "Track claimant, expense category, payment currency, receipt reference and requested reimbursement.",
      "Review reimbursement totals and prevent invalid claims exceeding the original expense."
    ],
    "integration": "Bank transfers, card feeds, receipt OCR and payroll integration are not included.",
    "metrics": [
      {
        "label": "Expense",
        "value": "₹3,250"
      },
      {
        "label": "Requested",
        "value": "₹3,000"
      },
      {
        "label": "Non-reimbursable",
        "value": "₹250"
      }
    ],
    "status": "Submitted"
  },
  {
    "slug": "projectflow",
    "name": "ProjectFlow",
    "group": "Operations",
    "title": "Projects & tasks",
    "description": "Plan tasks, assign owners, track deadlines and compare planned effort with progress.",
    "audience": "Project managers and delivery teams",
    "steps": [
      "Create and assign a task",
      "Record effort and progress",
      "Review deadlines and blockers"
    ],
    "capabilities": [
      "Track individual tasks with planned and logged hours, progress, owners and due dates.",
      "Flag overdue tasks and calculate effort remaining."
    ],
    "integration": "Team notifications, resource forecasting and third-party project integrations require additional connectors.",
    "metrics": [
      {
        "label": "Completion",
        "value": "60%"
      },
      {
        "label": "Logged effort",
        "value": "8 h"
      },
      {
        "label": "Effort remaining",
        "value": "4 h"
      }
    ],
    "status": "In progress"
  },
  {
    "slug": "assetflow",
    "name": "AssetFlow",
    "group": "Operations",
    "title": "Asset register",
    "description": "Maintain equipment and asset registers with location, ownership, condition and warranty tracking.",
    "audience": "Facilities, administration and operations teams",
    "steps": [
      "Register assets",
      "Maintain ownership and condition",
      "Review warranty dates"
    ],
    "capabilities": [
      "Maintain asset IDs, locations, custodians, cost, condition and warranty dates.",
      "Flag warranty expiry and assets that need repair."
    ],
    "integration": "Asset scanning, depreciation accounting, insurance and ERP synchronisation are not integrated.",
    "metrics": [
      {
        "label": "Purchase cost",
        "value": "₹65,000"
      },
      {
        "label": "Condition",
        "value": "Good"
      },
      {
        "label": "Warranty",
        "value": "7 days"
      }
    ],
    "status": "Active"
  },
  {
    "slug": "serviceflow",
    "name": "ServiceFlow",
    "group": "Operations",
    "title": "Service & work orders",
    "description": "Log customer service jobs, assign work orders, track deadlines and review completion.",
    "audience": "Maintenance, repair and service field teams",
    "steps": [
      "Create a work order",
      "Assign and track progress",
      "Record completion"
    ],
    "capabilities": [
      "Track work requests, assignments, priorities and service deadlines.",
      "Check estimated versus actual effort and require a completion date for completed work orders."
    ],
    "integration": "Dispatch automation, field GPS, automatic customer messages and parts ordering are not connected.",
    "metrics": [
      {
        "label": "Priority",
        "value": "High"
      },
      {
        "label": "Estimated effort",
        "value": "4 h"
      },
      {
        "label": "Actual effort",
        "value": "2 h"
      }
    ],
    "status": "In progress"
  },
  {
    "slug": "timeflow",
    "name": "TimeFlow",
    "group": "Operations",
    "title": "Timesheets & billable hours",
    "description": "Capture time entries, check overlaps and calculate billable hours and service amounts.",
    "audience": "Professional service teams and operations managers",
    "steps": [
      "Enter working time",
      "Deduct breaks and validate overlaps",
      "Calculate billable amount"
    ],
    "capabilities": [
      "Track employee, date, project, clock-in/out and breaks.",
      "Calculate net working time and billable amount, with overlap validation."
    ],
    "integration": "Payroll, attendance devices, invoicing and automated time tracking are not connected.",
    "metrics": [
      {
        "label": "Working hours",
        "value": "3 h"
      },
      {
        "label": "Billable hours",
        "value": "3 h"
      },
      {
        "label": "Billable amount",
        "value": "₹4,500"
      }
    ],
    "status": "Submitted"
  }
] as const;
export type Product = typeof products[number];
export const productGroups = ["Commerce","Customers","Operations","Marketing"] as const;
export function getProduct(slug: unknown): Product | undefined { return typeof slug === "string" ? products.find(p => p.slug === slug) : undefined; }
