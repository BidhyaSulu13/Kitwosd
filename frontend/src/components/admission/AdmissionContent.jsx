import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, SectionHeader } from '../../components/SharedUI';
import { SITE_INFO } from '../../data/kitwosd';
import { ADMISSION_CONTENT } from '../../data/admission';
import { addAdmissionApplication } from '../../admin/contentStore';
import { EASE_OUT } from '../../utils/embers';

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapePdfText(text) {
  return String(text || '')
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

async function loadLogoJpegBytes(src) {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = src;
    });
    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const bin = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return { bytes, width: size, height: size };
  } catch {
    return null;
  }
}

function getReceiptFormatLabel(file) {
  const name = (file?.name || '').toLowerCase();
  if (file?.type === 'application/pdf' || name.endsWith('.pdf')) return 'PDF Document';
  if (name.endsWith('.doc') || name.endsWith('.docx')) return 'Word Document';
  if (file?.type?.startsWith('image/')) {
    const ext = file.type.split('/')[1]?.toUpperCase() || 'IMAGE';
    return `Image (${ext === 'JPEG' ? 'JPG' : ext})`;
  }
  return 'Uploaded Document';
}

async function loadReceiptJpegBytes(src) {
  if (!src) return null;
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = src;
    });
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 400) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const bin = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return { bytes, width, height };
  } catch {
    return null;
  }
}

async function buildAdmissionPdfBlob(record, receiptPreviewUrl) {
  const [logoImg, receiptImg] = await Promise.all([
    loadLogoJpegBytes(SITE_INFO.logo),
    loadReceiptJpegBytes(receiptPreviewUrl),
  ]);

  let dispW = 0;
  let dispH = 0;
  let extraH = 0;
  if (receiptImg) {
    const scale = Math.min(460 / receiptImg.width, 220 / receiptImg.height);
    dispW = Math.round(receiptImg.width * scale);
    dispH = Math.round(receiptImg.height * scale);
    extraH = dispH + 46;
  }
  const pageH = 540 + extraH;
  const dy = extraH;

  const ops = [];
  const rect = (x, y, w, h, r, g, b, fill = true) => {
    ops.push(`${r} ${g} ${b} ${fill ? 'rg' : 'RG'}`);
    ops.push(`${x} ${y} ${w} ${h} re ${fill ? 'f' : 'S'}`);
  };
  const poly = (pts, r, g, b) => {
    ops.push(`${r} ${g} ${b} rg`);
    ops.push(`${pts[0][0]} ${pts[0][1]} m`);
    for (let i = 1; i < pts.length; i += 1) {
      ops.push(`${pts[i][0]} ${pts[i][1]} l`);
    }
    ops.push('h f');
  };
  const line = (x1, y1, x2, y2, w, r, g, b) => {
    ops.push(`${w} w`);
    ops.push(`${r} ${g} ${b} RG`);
    ops.push(`${x1} ${y1} m ${x2} ${y2} l S`);
  };
  const text = (str, x, y, size, bold, r, g, b) => {
    ops.push('BT');
    ops.push(`${bold ? '/F2' : '/F1'} ${size} Tf`);
    ops.push(`${r} ${g} ${b} rg`);
    ops.push(`1 0 0 1 ${x} ${y} Tm`);
    ops.push(`(${escapePdfText(str)}) Tj`);
    ops.push('ET');
  };

  // Top letterhead ribbon
  poly([[0, 524 + dy], [130, 524 + dy], [116, pageH], [0, pageH]], 0.055, 0.647, 0.914);
  poly([[116, 524 + dy], [595, 524 + dy], [595, pageH], [130, pageH]], 0.133, 0.251, 0.604);

  // Left logo (or fallback text mark)
  if (logoImg) {
    ops.push('q');
    ops.push(`56 0 0 56 44 ${439 + dy} cm`);
    ops.push('/Im1 Do');
    ops.push('Q');
  } else {
    rect(44, 440 + dy, 54, 54, 0.133, 0.251, 0.604, true);
    text('<kw/>', 52, 468 + dy, 12, true, 1, 1, 1);
  }

  // Company title
  text('KITWOSD IT SUPPORT', 108, 476 + dy, 15, true, 0.11, 0.19, 0.42);
  text('CENTER PVT.LTD', 108, 456 + dy, 15, true, 0.11, 0.19, 0.42);

  // Right-aligned contact block
  text('PAN : 609969946', 452, 490 + dy, 9.5, true, 0.11, 0.19, 0.42);
  text('Gwarko, Lalitpur, Nepal', 442, 475 + dy, 9, false, 0.28, 0.33, 0.41);
  text('www.kitwosd.com', 462, 462 + dy, 9, false, 0.28, 0.33, 0.41);
  text('info@kitwosd.com', 464, 449 + dy, 9, false, 0.28, 0.33, 0.41);
  text('+977-9801095004', 462, 436 + dy, 9, false, 0.28, 0.33, 0.41);

  // Letterhead divider
  line(44, 422 + dy, 551, 422 + dy, 1.2, 0.133, 0.251, 0.604);

  // Subject
  text('Subject: Edukit Admission Application', 44, 392 + dy, 11.5, true, 0.06, 0.09, 0.16);
  text(
    'This document records the admission details submitted for Edukit : The Educational Hub.',
    44,
    372 + dy,
    10,
    false,
    0.25,
    0.3,
    0.38
  );

  // Structured application rows
  const rows = [
    ['Full Name', record.name],
    ['Phone Number', record.phone],
    ['Email Address', record.email],
    ['Interested Course(s)', record.courses.join(', ')],
    ['Preferred Shift', record.shift],
    ['Class Mode', record.mode],
    ...(!receiptImg ? [['Payment Receipt', record.receiptFormat]] : []),
    ['Terms & Conditions', 'Accepted (85%+ attendance, non-refundable fee, office rules)'],
  ];

  let y = 344 + dy;
  for (let i = 0; i < rows.length; i += 1) {
    y -= 30;
    rect(44, y, 507, 30, i % 2 === 0 ? 0.973 : 1, i % 2 === 0 ? 0.98 : 1, i % 2 === 0 ? 0.988 : 1, true);
    ops.push('0.6 w');
    rect(44, y, 507, 30, 0.886, 0.91, 0.941, false);
    text(rows[i][0], 56, y + 11, 10, true, 0.28, 0.33, 0.41);
    text(rows[i][1], 195, y + 11, 10, false, 0.06, 0.09, 0.16);
  }

  // Uploaded receipt image embedded in the PDF
  if (receiptImg) {
    const labelY = y - 22;
    text('Payment Receipt:', 44, labelY, 10, true, 0.11, 0.19, 0.42);
    const imgY = labelY - 10 - dispH;
    ops.push('0.6 w');
    rect(44, imgY, dispW + 4, dispH + 4, 0.886, 0.91, 0.941, false);
    ops.push('q');
    ops.push(`${dispW} 0 0 ${dispH} 46 ${imgY + 2} cm`);
    ops.push('/Im2 Do');
    ops.push('Q');
  }

  // Bottom-right letterhead ribbon
  poly([[320, 0], [595, 0], [595, 22], [336, 22]], 0.133, 0.251, 0.604);
  poly([[390, 0], [595, 0], [595, 22], [406, 22]], 0.055, 0.647, 0.914);

  const enc = new TextEncoder();
  const streamBytes = enc.encode(ops.join('\n'));
  const xObjEntries = [];
  if (logoImg) xObjEntries.push('/Im1 7 0 R');
  if (receiptImg) xObjEntries.push(`/Im2 ${logoImg ? 8 : 7} 0 R`);
  const xObjRes = xObjEntries.length > 0 ? ` /XObject << ${xObjEntries.join(' ')} >>` : '';

  const chunks = [];
  const offsets = [0];
  let len = 0;
  const pushStr = (s) => {
    const b = enc.encode(s);
    chunks.push(b);
    len += b.length;
  };
  const pushBytes = (b) => {
    chunks.push(b);
    len += b.length;
  };

  pushStr('%PDF-1.4\n');
  const addObj = (id, bodyStr, binaryStream = null) => {
    offsets[id] = len;
    pushStr(`${id} 0 obj\n${bodyStr}`);
    if (binaryStream) {
      pushBytes(binaryStream);
      pushStr('\nendstream\nendobj\n');
    } else {
      pushStr('\nendobj\n');
    }
  };

  addObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  addObj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  addObj(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 ${pageH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >>${xObjRes} >> /Contents 6 0 R >>`
  );
  addObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  addObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  addObj(6, `<< /Length ${streamBytes.length} >>\nstream\n`, streamBytes);
  let nextId = 7;
  if (logoImg) {
    addObj(
      nextId,
      `<< /Type /XObject /Subtype /Image /Width ${logoImg.width} /Height ${logoImg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoImg.bytes.length} >>\nstream\n`,
      logoImg.bytes
    );
    nextId += 1;
  }
  if (receiptImg) {
    addObj(
      nextId,
      `<< /Type /XObject /Subtype /Image /Width ${receiptImg.width} /Height ${receiptImg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${receiptImg.bytes.length} >>\nstream\n`,
      receiptImg.bytes
    );
    nextId += 1;
  }

  const objCount = nextId;
  const xrefOffset = len;
  let xref = `xref\n0 ${objCount}\n0000000000 65535 f \n`;
  for (let i = 1; i < objCount; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushStr(xref);

  return new Blob(chunks, { type: 'application/pdf' });
}

function AnimatedSelect({ id, value, placeholder, options, onChange, triggerClass }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative mt-2">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${triggerClass} mt-0 flex cursor-pointer items-center justify-between text-left ${open ? 'border-[#22409A] ring-2 ring-[#BFDBFE]' : ''
          }`}
      >
        <span className={value ? 'text-[#0F172A]' : 'text-[#94A3B8]'}>
          {value || placeholder}
        </span>
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 ${open ? 'rotate-180 text-[#22409A]' : ''
            }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute left-0 right-0 z-30 mt-1.5 rounded-2xl border border-[#CBD5E1] bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)]"
          >
            {options.map((opt) => {
              const selected = value === opt;
              return (
                <li key={opt} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${selected
                      ? 'bg-[#22409A] font-semibold text-white'
                      : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                      }`}
                  >
                    <span>{opt}</span>
                    {selected && (
                      <svg
                        viewBox="0 0 16 16"
                        className="h-4 w-4 text-white"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                      </svg>
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdmissionPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');
  const [otherCourseText, setOtherCourseText] = useState('');
  const [mode, setMode] = useState('');
  const [shift, setShift] = useState('');
  const [otherShiftText, setOtherShiftText] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [paymentFile, setPaymentFile] = useState(null);
  const [paymentPreviewUrl, setPaymentPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessAnim, setShowSuccessAnim] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    };
  }, [paymentPreviewUrl]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleSelectFile = (file) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        paymentFile: 'File size exceeds the 10 MB limit. Please upload a smaller file.',
      }));
      return;
    }

    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);

    const isImage = file.type.startsWith('image/');
    setPaymentFile(file);
    setPaymentPreviewUrl(isImage ? URL.createObjectURL(file) : '');
    setErrors((prev) => ({ ...prev, paymentFile: undefined }));
  };

  const removePaymentFile = () => {
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setPaymentFile(null);
    setPaymentPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setCourse('');
    setOtherCourseText('');
    setMode('');
    setShift('');
    setOtherShiftText('');
    setAgreedTerms(false);
    removePaymentFile();
    setErrors({});
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl('');
    setPdfPreviewOpen(false);
    setSubmittedRecord(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'Please enter your full name.';
    }
    const cleanPhone = phone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    const nepalLocalDigits =
      (cleanPhone.startsWith('+977') || (phoneDigits.startsWith('977') && phoneDigits.length === 13))
        ? phoneDigits.slice(3)
        : phoneDigits;
    const isValidPhone =
      /^\+?[\d\s\-()]+$/.test(cleanPhone) && /^(98[012456]|97[0456])\d{7}$/.test(nepalLocalDigits);

    if (!cleanPhone) {
      nextErrors.phone = 'Please enter your WhatsApp number.';
    } else if (!isValidPhone) {
      nextErrors.phone = 'Please enter a valid 10-digit Nepal WhatsApp number (NTC or Ncell, e.g. 98XXXXXXXX).';
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'That doesn’t look like a valid email address. Please check and try again.';
    }

    const resolvedCourse =
      course === 'Other' ? (otherCourseText.trim() ? `Other: ${otherCourseText.trim()}` : '') : course;
    const coursesList = resolvedCourse ? [resolvedCourse] : [];
    if (!resolvedCourse) {
      nextErrors.courses =
        course === 'Other' ? 'Please specify your course.' : 'Please select a course.';
    }

    if (!mode) {
      nextErrors.mode = 'Please choose online or offline.';
    }

    const resolvedShift =
      shift === 'Other'
        ? otherShiftText.trim()
          ? `Other: ${otherShiftText.trim()}`
          : ''
        : shift;
    if (!resolvedShift) {
      nextErrors.shift =
        shift === 'Other'
          ? 'Please specify your preferred shift.'
          : 'Please select your preferred shift.';
    }

    if (!agreedTerms) {
      nextErrors.terms = 'Please acknowledge the Terms & Conditions before submitting.';
    }

    if (!paymentFile) {
      nextErrors.paymentFile = 'Please upload the screenshot or receipt of the payment you made.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    const record = {
      name: name.trim(),
      phone: phone.trim().startsWith('+977') ? phone.trim() : `+977 ${phone.trim().replace(/^977/, '')}`,
      email: email.trim() || 'Not provided',
      courses: coursesList,
      shift: resolvedShift,
      mode,
      receiptFormat: getReceiptFormatLabel(paymentFile),
      isPdf:
        paymentFile.type === 'application/pdf' ||
        paymentFile.name.toLowerCase().endsWith('.pdf'),
      submittedAt: new Date().toLocaleString(),
    };
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    let receiptImage = '';
    const isPdfFile =
      paymentFile?.type === 'application/pdf' ||
      paymentFile?.name?.toLowerCase().endsWith('.pdf');
    if (paymentFile?.type?.startsWith('image/') || isPdfFile) {
      receiptImage = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(paymentFile);
      });
    }
    try {
      await addAdmissionApplication({
        ...record,
        receiptFileName: paymentFile.name,
        receiptFileSize: paymentFile.size,
        receiptImage,
      });
    } catch (submissionError) {
      setIsSubmitting(false);
      setErrors({ submission: submissionError.message });
      return;
    }
    const blob = await buildAdmissionPdfBlob(record, paymentPreviewUrl);
    setPdfUrl(URL.createObjectURL(blob));
    setPdfPreviewOpen(false);
    setIsSubmitting(false);
    setShowSuccessAnim(true);
    setSubmittedRecord(record);
    window.setTimeout(() => setShowSuccessAnim(false), 2550);
  };

  const inputClass =
    'mt-2 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#22409A] focus:ring-2 focus:ring-[#BFDBFE]';

  return (
    <main className="min-h-screen bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-gradient-to-b from-[#EFF6FF] via-[#F8FAFC] to-white px-6 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeader
            eyebrow="Admission Open · Enroll Now"
            headingId="admission-heading"
            title="Edukit : The"
            accent="Educational Hub"
            description="Fill this form to get enroll into the course. Before this read the Terms and Condition Properly."
          />
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 md:px-10 md:py-14">
        <div className="mx-auto grid max-w-[1200px] gap-8 lg:grid-cols-[1.35fr_0.9fr] lg:items-start">
          {/* Left column: Terms and admission form */}
          <div className="space-y-6">
            {/* Terms and Conditions Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_14px_38px_-24px_rgba(15,23,42,0.14)]"
            >
              <div className="h-2 w-full bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9]" />
              <div className="p-6 sm:p-8">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#22409A]">
                  Before You Enroll
                </p>
                <h2 className="font-display mt-2 text-xl font-bold text-[#0F172A] sm:text-2xl">
                  Terms and Conditions
                </h2>
                <p className="mt-2 text-sm text-[#475569]">
                  Fill this form to get enroll into the course. Before this read the Terms and
                  Condition Properly :
                </p>

                <ol className="mt-5 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm leading-relaxed text-[#1E293B]">
                  {ADMISSION_CONTENT.terms.map((rule, index) => (
                    <li key={rule} className="flex gap-3">
                      <span className="font-display inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#22409A] text-xs font-bold text-white">
                        {index + 1}
                      </span>
                      <span className="font-medium">{rule}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </motion.div>

            {/* Form or Submitted Confirmation */}
            {submittedRecord ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="rounded-2xl border border-[#22409A]/25 bg-white p-6 shadow-[0_20px_50px_-24px_rgba(34,64,154,0.25)] sm:p-8"
              >
                <div className="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#166534]">
                  Application Prepared
                </div>
                <h3 className="font-display mt-4 text-2xl font-bold text-[#0F172A]">
                  Thank you, {submittedRecord.name}!
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  Your Edu-kit admission details are ready below. Send your application summary
                  with the payment screenshot ({submittedRecord.fileName}) to confirm your seat at{' '}
                  <span className="font-semibold text-[#22409A]">{SITE_INFO.email}</span>.
                </p>

                <dl className="mt-6 grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Name
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Phone
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Email
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Preferred Shift
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.shift}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Class Mode
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.mode}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Interested Course(s)
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap gap-2">
                      {submittedRecord.courses.map((course) => (
                        <span
                          key={course}
                          className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#22409A]"
                        >
                          {course}
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Payment Receipt
                    </dt>
                    <dd className="mt-2">
                      {paymentPreviewUrl ? (
                        <img
                          src={paymentPreviewUrl}
                          alt="Uploaded payment screenshot"
                          className="max-h-56 w-auto rounded-xl border border-[#CBD5E1] bg-white object-contain p-1 shadow-xs"
                        />
                      ) : (
                        <div className="inline-flex items-center gap-3 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FEE2E2] text-xs font-extrabold text-[#DC2626]">
                            {submittedRecord.isPdf ? 'PDF' : 'DOC'}
                          </span>
                          <p className="text-sm font-semibold text-[#0F172A]">
                            {submittedRecord.receiptFormat}
                          </p>
                        </div>
                      )}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {pdfUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() => setPdfPreviewOpen(true)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#2563EB]"
                      >
                        View PDF
                      </button>
                      <a
                        href={pdfUrl}
                        download={`edukit-admission-${submittedRecord.name
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, '') || 'form'}.pdf`}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#22409A]/30 bg-[#EFF6FF] px-5 py-3 text-sm font-bold text-[#22409A] transition hover:bg-[#22409A] hover:text-white"
                      >
                        Download PDF
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="cursor-pointer rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-semibold text-[#475569] transition hover:border-[#22409A] hover:text-[#22409A]"
                  >
                    Submit Another Response
                  </button>
                </div>

                <AnimatePresence>
                  {pdfPreviewOpen && pdfUrl && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-[95] flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-sm"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Admission Form PDF Viewer"
                      onClick={() => setPdfPreviewOpen(false)}
                    >
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ duration: 0.2, ease: EASE_OUT }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_32px_90px_-20px_rgba(15,23,42,0.45)]"
                      >
                        <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
                          <span className="font-display text-sm font-bold text-[#0F172A]">
                            Admission Form PDF
                          </span>
                          <div className="flex items-center gap-3">
                            <a
                              href={pdfUrl}
                              download={`edukit-admission-${submittedRecord.name
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, '-')
                                .replace(/^-|-$/g, '') || 'form'}.pdf`}
                              className="rounded-lg bg-[#22409A] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#2563EB]"
                            >
                              Download PDF
                            </a>
                            <button
                              type="button"
                              onClick={() => setPdfPreviewOpen(false)}
                              className="cursor-pointer rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] transition hover:border-[#22409A] hover:text-[#22409A]"
                            >
                              Close
                            </button>
                          </div>
                        </div>
                        <iframe
                          src={pdfUrl}
                          title="Edu-kit Admission Form PDF"
                          className="h-[70vh] w-full bg-white"
                        />
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-7">
                  <p className="mb-4 text-xs font-semibold text-[#DC2626]">
                    * Indicates required question
                  </p>

                  <div className="space-y-5">
                    {/* Name * */}
                    <div>
                      <label
                        htmlFor="adm-name"
                        className="font-display block text-sm font-bold text-[#0F172A]"
                      >
                        Name <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="adm-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="Your full name"
                        autoComplete="name"
                        required
                        className={inputClass}
                      />
                      {errors.name && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.name}</p>
                      )}
                    </div>

                    {/* Phone * */}
                    <div>
                      <label
                        htmlFor="adm-phone"
                        className="font-display block text-sm font-bold text-[#0F172A]"
                      >
                        WhatsApp Number <span className="text-[#DC2626]">*</span>
                      </label>
                      <div className="relative mt-2 flex items-center">
                        <span className="pointer-events-none absolute left-3.5 inline-flex items-center gap-1.5 border-r border-slate-200 pr-2.5 text-sm font-semibold text-[#0F172A]">
                          <svg viewBox="0 0 32 32" className="h-4 w-4 text-[#25D366]" fill="currentColor" aria-hidden="true">
                            <path d="M16.02 3.2A12.72 12.72 0 0 0 5.1 22.44L3.4 28.7l6.42-1.68A12.73 12.73 0 1 0 16.02 3.2Zm0 23.15c-1.97 0-3.9-.53-5.58-1.55l-.4-.24-3.81 1 1.02-3.72-.26-.41a10.39 10.39 0 1 1 9.03 4.92Zm5.7-7.78c-.31-.16-1.85-.91-2.13-1.02-.29-.1-.5-.16-.71.16-.21.31-.81 1.02-.99 1.23-.18.21-.36.24-.67.08-.31-.16-1.31-.48-2.49-1.53-.92-.82-1.54-1.83-1.72-2.14-.18-.31-.02-.48.14-.64.14-.14.31-.36.47-.54.16-.18.21-.31.31-.52.1-.21.05-.39-.03-.55-.08-.16-.71-1.71-.97-2.34-.25-.61-.51-.52-.71-.53h-.6c-.21 0-.55.08-.83.39-.29.31-1.09 1.06-1.09 2.59s1.12 3 1.28 3.21c.16.21 2.2 3.36 5.33 4.71.74.32 1.32.51 1.77.65.74.24 1.41.2 1.94.12.59-.09 1.85-.76 2.11-1.5.26-.73.26-1.36.18-1.49-.08-.13-.29-.21-.6-.37Z" />
                          </svg>
                          <span>+977</span>
                        </span>
                        <input
                          id="adm-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            setErrors((prev) => ({ ...prev, phone: undefined }));
                          }}
                          placeholder="98XXXXXXXX"
                          autoComplete="tel-national"
                          maxLength={14}
                          required
                          className={`${inputClass} mt-0 pl-[5.75rem]`}
                        />
                      </div>
                      {errors.phone && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.phone}</p>
                      )}
                    </div>

                    {/* Email */}
                    <div>
                      <label
                        htmlFor="adm-email"
                        className="font-display block text-sm font-bold text-[#0F172A]"
                      >
                        Email <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="adm-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                        }}
                        placeholder="Your email address"
                        autoComplete="email"
                        required
                        className={inputClass}
                      />
                      {errors.email && (
                        <p className="mt-1.5 text-xs font-medium text-red-600">{errors.email}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Course, shift and class mode dropdowns */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-7">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="adm-course" className="font-display block text-sm font-bold text-[#0F172A]">
                        Which course you are interested for ? <span className="text-[#DC2626]">*</span>
                      </label>
                      <AnimatedSelect
                        id="adm-course"
                        value={course}
                        placeholder="Select a course"
                        options={ADMISSION_CONTENT.courses}
                        onChange={(val) => {
                          setCourse(val);
                          setErrors((prev) => ({ ...prev, courses: undefined }));
                        }}
                        triggerClass={inputClass}
                      />
                      {errors.courses && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.courses}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-shift" className="font-display block text-sm font-bold text-[#0F172A]">
                        Which shift you prefer ? <span className="text-[#DC2626]">*</span>
                      </label>
                      <AnimatedSelect
                        id="adm-shift"
                        value={shift}
                        placeholder="Select a shift"
                        options={ADMISSION_CONTENT.shifts}
                        onChange={(val) => {
                          setShift(val);
                          setErrors((prev) => ({ ...prev, shift: undefined }));
                        }}
                        triggerClass={inputClass}
                      />
                      {errors.shift && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.shift}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-mode" className="font-display block text-sm font-bold text-[#0F172A]">
                        Online or offline ? <span className="text-[#DC2626]">*</span>
                      </label>
                      <AnimatedSelect
                        id="adm-mode"
                        value={mode}
                        placeholder="Select class mode"
                        options={ADMISSION_CONTENT.modes}
                        onChange={(val) => {
                          setMode(val);
                          setErrors((prev) => ({ ...prev, mode: undefined }));
                        }}
                        triggerClass={inputClass}
                      />
                      {errors.mode && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.mode}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Upload payment screenshot * */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-7">
                  <label className="font-display block text-sm font-bold text-[#0F172A]">
                    Upload the screenshot of the payment you have made !!{' '}
                    <span className="text-[#DC2626]">*</span>
                  </label>
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    Upload 1 supported file: PDF, document, or image. Max 10 MB.
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={(e) => handleSelectFile(e.target.files?.[0])}
                    className="sr-only"
                    id="adm-payment-file"
                  />

                  {!paymentFile ? (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        handleSelectFile(e.dataTransfer.files?.[0]);
                      }}
                      className={`mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${dragActive
                        ? 'border-[#22409A] bg-[#EFF6FF]'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#22409A]/50'
                        }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-8 w-8 text-[#22409A]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      <p className="mt-3 text-sm font-medium text-[#334155]">
                        Drag &amp; drop your payment receipt here, or
                      </p>
                      <label
                        htmlFor="adm-payment-file"
                        className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#22409A]/30 bg-white px-4 py-2 text-xs font-bold text-[#22409A] shadow-sm transition hover:bg-[#22409A] hover:text-white"
                      >
                        Add file
                      </label>
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        {paymentPreviewUrl ? (
                          <img
                            src={paymentPreviewUrl}
                            alt="Uploaded payment screenshot preview"
                            className="h-14 w-14 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-xs font-bold text-[#22409A]">
                            DOC
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0F172A]">
                            {paymentFile.name}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {formatFileSize(paymentFile.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={removePaymentFile}
                        className="shrink-0 cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-[#FEF2F2]"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  {errors.paymentFile && (
                    <p className="mt-2 text-xs font-medium text-[#DC2626]">{errors.paymentFile}</p>
                  )}
                </div>

                {/* Terms & Conditions acknowledgment */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:px-7">
                  <label className="flex cursor-pointer items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => {
                        setAgreedTerms(e.target.checked);
                        setErrors((prev) => ({ ...prev, terms: undefined }));
                      }}
                      className="mt-0.5 h-4 w-4 accent-[#22409A]"
                    />
                    <span className="font-medium text-[#0F172A]">
                      I have read and accept the Terms &amp; Conditions above{' '}
                      <span className="text-[#DC2626]">*</span>
                    </span>
                  </label>
                  {errors.terms && (
                    <p className="mt-2 text-xs font-medium text-[#DC2626]">{errors.terms}</p>
                  )}
                </div>

                {/* Submit / Clear Actions */}
                {errors.submission && <p role="alert" className="w-full rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{errors.submission}</p>}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="group inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#22409A] px-7 py-3.5 font-display text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(34,64,154,0.45)] transition hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-75"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" aria-hidden="true" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Admission Form</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-[#64748B] transition hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]"
                  >
                    Clear form
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Fonepay QR Code Payment Card */}
          <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_24px_60px_-28px_rgba(15,23,42,0.18)]">
              <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#22409A]">
                  QR Code Payment
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Scan to pay your admission fee before uploading receipt
                </p>
              </div>

              <div className="flex flex-col items-center px-6 py-7 text-center">
                <p className="text-xs font-semibold text-[#475569]">We Accept</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="rounded bg-[#D31C2B] px-2 py-0.5 text-sm font-extrabold tracking-tight text-white">
                    fone
                  </span>
                  <span className="text-base font-extrabold tracking-tight text-[#0F172A]">
                    pay
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-[#475569]">
                  नेपाल राष्ट्र बैंकबाट अनुमति प्राप्त
                </p>

                <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-inner">
                  <img
                    src="/edukit-fonepay-qr.png"
                    alt="Kitwosd IT Support Centre Private Limited Fonepay QR Code"
                    className="h-56 w-56 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>

                <h3 className="font-display mt-5 text-sm font-extrabold uppercase tracking-wide text-[#0F172A]">
                  KITWOSD IT SUPPORT CENTRE PRIVATE LIMITED
                </h3>
                <p className="mt-1.5 text-xs font-medium text-[#475569]">
                  Terminal: <span className="font-mono text-[#0F172A]">2222410005536874</span>
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#475569]">
                  Address: <span className="text-[#0F172A]">GWARKO BRANCH</span>
                </p>

                <a
                  href="/edukit-fonepay-qr.png"
                  download="kitwosd-fonepay-qr.png"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#22409A] transition hover:border-[#22409A]"
                >
                  Download QR Code
                </a>
              </div>

              <div className="grid grid-cols-2 border-t border-[#E2E8F0] text-[11px] leading-snug">
                <div className="flex items-start gap-2 bg-[#C81E2B] px-4 py-3 text-white">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#C81E2B]">
                    1
                  </span>
                  <span>
                    Open your fonepay Member Mobile Banking app / Digital Wallet / UnionPay
                  </span>
                </div>
                <div className="flex items-start gap-2 bg-[#E2E8F0] px-4 py-3 text-[#7F1D1D]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#C81E2B]">
                    2
                  </span>
                  <span>
                    Scan this code, confirm the payment details and make quick payments.
                  </span>
                </div>
              </div>

              {/* Curtain: covers the QR card and sweeps open smoothly from right to left on tap */}
              <motion.button
                type="button"
                aria-label="Tap to reveal QR code"
                aria-hidden={qrOpen}
                tabIndex={qrOpen ? -1 : 0}
                onClick={() => setQrOpen(true)}
                initial={false}
                animate={{
                  clipPath: qrOpen ? 'inset(0 100% 0 0)' : 'inset(0 0% 0 0)',
                }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                style={{ pointerEvents: qrOpen ? 'none' : 'auto' }}
                className="group absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_at_50%_38%,#2B4FB8_0%,#22409A_55%,#1B347F_100%)] px-8 text-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
              >
                <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] ring-4 ring-white/15 transition-transform duration-300 group-hover:scale-105">
                  <span className="absolute inset-0 animate-ping rounded-full bg-white/25 [animation-duration:2.2s]" aria-hidden="true" />
                  <img src={SITE_INFO.logo} alt="" className="relative h-[86px] w-[86px] rounded-full object-contain" />
                </span>
                <span>
                  <span className="font-display block text-[11px] font-bold uppercase tracking-[0.2em] text-[#BFDBFE]">
                    QR Code Payment
                  </span>
                  <span className="font-display mt-2 block text-2xl font-bold tracking-[-0.02em]">
                    Tap to reveal
                  </span>
                  <span className="mt-2 block text-xs text-white/70">
                    Scan to pay your admission fee before uploading receipt
                  </span>
                </span>
              </motion.button>

              {qrOpen && (
                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  aria-label="Hide QR code"
                  className="absolute right-3 top-3 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] transition hover:border-[#22409A] hover:text-[#22409A]"
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              )}
            </div>
          </aside>
        </div>
      </section>
      <AnimatePresence>
        {showSuccessAnim && submittedRecord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[98] flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-md"
            aria-live="polite"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 22 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -14 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              {/* Envelope and seal confirmation animation */}
              <div
                className="relative h-[210px] w-[320px] sm:h-[225px] sm:w-[350px]"
                style={{ perspective: '1200px' }}
              >
                {/* Ambient glow behind envelope */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1.08 }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 rounded-full bg-[#38BDF8]/25 blur-3xl"
                />

                {/* Envelope Back Base */}
                <div className="absolute inset-x-0 bottom-0 h-[175px] overflow-hidden rounded-2xl border border-[#1E3A8A]/40 bg-gradient-to-br from-[#1B347F] to-[#132660] shadow-[0_32px_70px_-18px_rgba(15,23,42,0.55)] sm:h-[188px]" />

                {/* Sliding Official Admission Document */}
                <motion.div
                  initial={{ y: -58, opacity: 0, scale: 0.96 }}
                  animate={{ y: [-58, -12, 18], opacity: [0, 1, 1], scale: [0.96, 1, 0.96] }}
                  transition={{ duration: 0.78, times: [0, 0.48, 1], ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-5 bottom-6 z-10 rounded-xl border border-[#CBD5E1] bg-white p-4 shadow-lg"
                >
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                    <span className="font-display text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#22409A]">
                      Edu-Kit Admission
                    </span>
                    <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[9px] font-bold text-[#22409A]">
                      OFFICIAL
                    </span>
                  </div>
                  <p className="mt-2.5 truncate font-display text-sm font-bold text-[#0F172A]">
                    {submittedRecord.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-[#64748B]">
                    {submittedRecord.courses.join(', ')} · {submittedRecord.shift}
                  </p>
                  <div className="mt-3 space-y-1.5">
                    <div className="h-1.5 w-3/4 rounded-full bg-[#E2E8F0]" />
                    <div className="h-1.5 w-1/2 rounded-full bg-[#E2E8F0]" />
                  </div>
                </motion.div>

                {/* Envelope Front Pocket (Left/Right/Bottom V-fold) */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[175px] overflow-hidden rounded-2xl sm:h-[188px]">
                  <svg viewBox="0 0 350 188" className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
                    <polygon points="0,0 175,104 0,188" fill="#22409A" />
                    <polygon points="350,0 175,104 350,188" fill="#1E3A8A" />
                    <polygon points="0,188 175,92 350,188" fill="#2548AD" />
                    <polyline points="0,0 175,104 350,0" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
                  </svg>
                </div>

                {/* Envelope flap */}
                <motion.div
                  initial={{ rotateX: -175 }}
                  animate={{ rotateX: 0 }}
                  transition={{ duration: 0.68, delay: 0.58, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    transformOrigin: 'top center',
                    transformStyle: 'preserve-3d',
                    backfaceVisibility: 'hidden',
                  }}
                  className="pointer-events-none absolute inset-x-0 top-[35px] z-30 h-[106px] sm:top-[37px] sm:h-[112px]"
                >
                  <svg viewBox="0 0 350 112" className="h-full w-full drop-shadow-[0_10px_18px_rgba(15,23,42,0.28)]" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="kw-flap-grad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#2B52C4" />
                        <stop offset="100%" stopColor="#1D388A" />
                      </linearGradient>
                    </defs>
                    <polygon points="0,0 350,0 175,106" fill="url(#kw-flap-grad)" />
                    <polyline points="0,0 175,106 350,0" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
                  </svg>
                </motion.div>

                {/* Wax seal stamp */}
                <motion.div
                  initial={{ scale: 1.75, opacity: 0, rotate: -10 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{
                    delay: 1.15,
                    type: 'spring',
                    stiffness: 220,
                    damping: 24,
                  }}
                  className="absolute left-1/2 top-[118px] z-40 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:top-[126px]"
                >
                  <motion.span
                    initial={{ scale: 0.75, opacity: 0.7 }}
                    animate={{ scale: 1.8, opacity: 0 }}
                    transition={{ delay: 1.25, duration: 0.85, ease: 'easeOut' }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border-2 border-[#FDE68A]"
                  />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FDE68A]/90 bg-gradient-to-br from-[#F59E0B] via-[#D97706] to-[#B45309] shadow-[0_10px_24px_-4px_rgba(15,23,42,0.55)]">
                    <svg viewBox="0 0 36 36" className="h-8 w-8 text-white" fill="none" aria-hidden="true">
                      <motion.path
                        d="M9.5 18.5L15.5 24.5L26.5 12.5"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 1.3, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>
                  </div>
                </motion.div>
              </div>

              {/* Caption below envelope */}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.05, duration: 0.3, ease: EASE_OUT }}
                className="font-display mt-6 text-lg font-bold tracking-[-0.02em] text-white"
              >
                Admission Sealed &amp; Received
              </motion.p>
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.15, duration: 0.3, ease: EASE_OUT }}
                className="mt-1 text-xs font-medium text-blue-100/85"
              >
                Preparing your official PDF summary...
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
