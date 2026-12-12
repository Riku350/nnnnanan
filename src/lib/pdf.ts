import { jsPDF } from 'jspdf';
import type { BookingRecord, SiteSettings } from '../types/domain';

export function downloadBookingPdf(booking: BookingRecord, settings: SiteSettings): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Deep Forest Green header banner
  doc.setFillColor(13, 36, 27);
  doc.rect(0, 0, pageWidth, 132, 'F');

  // Champagne Gold rule
  doc.setFillColor(200, 164, 93);
  doc.rect(0, 132, pageWidth, 4, 'F');

  // Brand title
  doc.setTextColor(223, 192, 127);
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.text(settings.business_name || 'Riddhi Siddhi Yatra Club', 48, 62);

  doc.setTextColor(235, 240, 237);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text('OFFICIAL BOOKING CONFIRMATION PASS · RISHIKESH, UTTARAKHAND', 48, 86);
  doc.text(settings.address || 'Anand Dham Ashram, Near Paid al Marg, Laxman Jhula, Rishikesh', 48, 106);

  // Booking ID & Status box
  doc.setFillColor(250, 249, 246);
  doc.setDrawColor(214, 206, 188);
  doc.roundedRect(48, 162, pageWidth - 96, 82, 8, 8, 'FD');

  doc.setTextColor(76, 97, 88);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('BOOKING REFERENCE ID', 68, 188);
  doc.text('CURRENT STATUS', pageWidth - 200, 188);

  doc.setTextColor(13, 36, 27);
  doc.setFont('courier', 'bold');
  doc.setFontSize(20);
  doc.text(booking.booking_code, 68, 218);

  const statusColor: Record<string, [number, number, number]> = {
    Confirmed: [22, 130, 74],
    Completed: [13, 84, 130],
    Pending: [176, 120, 20],
    Rejected: [185, 38, 38],
  };
  const [sr, sg, sb] = statusColor[booking.status] || [13, 36, 27];
  doc.setTextColor(sr, sg, sb);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(booking.status.toUpperCase(), pageWidth - 200, 218);

  // Reservation details table
  let y = 282;
  doc.setTextColor(13, 36, 27);
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.text('Reservation Summary', 48, y);
  y += 18;
  doc.setDrawColor(200, 164, 93);
  doc.line(48, y, pageWidth - 48, y);
  y += 28;

  const rows: Array<[string, string]> = [
    ['Experience / Service', booking.service_name],
    ['Travel Date', booking.travel_date],
    ['Traveller Full Name', booking.customer_name],
    ['Mobile Number', booking.customer_phone],
    ['Number of Guests', `${booking.people_count} ${booking.people_count === 1 ? 'Person' : 'People'}`],
    ['Rate per Guest / Unit', `INR ${booking.unit_price.toLocaleString('en-IN')}`],
    ['Estimated Total Amount', `INR ${booking.total_amount.toLocaleString('en-IN')}`],
    ['Submitted On', new Date(booking.created_at + (booking.created_at.includes('Z') ? '' : 'Z')).toLocaleString('en-IN')],
  ];

  if (booking.notes) rows.push(['Guest Notes', booking.notes]);
  if (booking.admin_notes) rows.push(['Desk Remarks', booking.admin_notes]);

  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(76, 97, 88);
    doc.text(label, 48, y);

    doc.setFont('helvetica', label === 'Estimated Total Amount' ? 'bold' : 'normal');
    doc.setFontSize(11);
    doc.setTextColor(16, 36, 28);
    const wrapped = doc.splitTextToSize(value, pageWidth - 260);
    doc.text(wrapped, 220, y);

    const rowHeight = Math.max(26, wrapped.length * 16 + 10);
    doc.setDrawColor(235, 232, 224);
    doc.line(48, y + rowHeight - 12, pageWidth - 48, y + rowHeight - 12);
    y += rowHeight;
  }

  // Payment & Desk contact footer box
  y += 18;
  doc.setFillColor(244, 241, 234);
  doc.roundedRect(48, y, pageWidth - 96, 118, 8, 8, 'F');

  doc.setTextColor(13, 36, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Payment & Reporting Instructions', 66, y + 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(58, 74, 67);
  doc.text(`Official UPI ID: ${settings.upi_id || 'riddhisiddhiyatra@okaxis'} (${settings.upi_payee_name || settings.business_name})`, 66, y + 48);
  doc.text(`Rishikesh Desk Phone: +91 ${settings.phone || '9458105749'}   |   WhatsApp: +91 ${settings.whatsapp || '9997393864'}`, 66, y + 66);
  doc.text(`Email: ${settings.business_email || 'riddhisiddhiyatraclub@gmail.com'}   |   Host: ${settings.owner_name || 'Prem Sagar Kushwaha'}`, 66, y + 84);
  doc.text('Please carry this Booking ID when reporting at Anand Dham Ashram, Laxman Jhula.', 66, y + 102);

  doc.save(`${booking.booking_code}.pdf`);
}
