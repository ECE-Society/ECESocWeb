"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MagneticWrap } from "@/modules/home/components/magnetic-button";

const fadeUp = {
  hidden: { opacity: 0.2, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } }
};

type FormField = 'firstName' | 'lastName' | 'email' | 'role' | 'company' | 'batch' | 'linkedin' | 'photoUrl';

export function AlumniNetwork() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    role: '',
    company: '',
    batch: '',
    linkedin: '',
    photoUrl: '',
    botField: '' // Honeypot
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FormField, string>>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name as FormField]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (status === 'error' || status === 'success') {
      setStatus('idle');
      setErrorMessage('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.botField) return;

    const errors: Partial<Record<FormField, string>> = {};
    if (!formData.firstName.trim()) errors.firstName = 'Required';
    if (!formData.lastName.trim()) errors.lastName = 'Required';
    if (!formData.email.trim()) {
      errors.email = 'Required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Enter a valid email (e.g. name@domain.com)';
    }
    if (!formData.role.trim()) errors.role = 'Required';
    if (!formData.company.trim()) errors.company = 'Required';
    if (!formData.batch.trim()) errors.batch = 'Required (e.g. K20)';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatus('error');
      setErrorMessage('Please review the highlighted fields above.');
      return;
    }

    setFieldErrors({});
    setStatus('loading');
    setErrorMessage('');

    try {
      const url = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;
      if (!url) throw new Error("Apps Script URL is not configured in .env.");

      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      setStatus('success');
      setFormData({
        firstName: '', lastName: '', email: '', role: '', company: '', batch: '', linkedin: '', photoUrl: '', botField: ''
      });
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMessage('Could not submit right now. Please try again in a moment.');
    }
  };

  const inputBaseClass = (hasError?: string) =>
    `w-full bg-[#1A1A1A] border rounded-full px-4 py-3 text-sm text-white placeholder:text-neutral-400/80 transition-colors ${
      hasError ? 'border-red-400/70 focus:border-red-400' : 'border-white/10 focus:border-[#2DD4BF]/60 focus:bg-[#202020]'
    }`;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-60px" }}
        variants={fadeUp}
        className="bg-[#1A1A1A] border border-white/10 rounded-3xl overflow-hidden shadow-2xl relative"
      >
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[#2DD4BF]/5 blur-[120px] rounded-full pointer-events-none -translate-y-1/2 translate-x-1/3"></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 relative z-10">
          <div className="p-8 md:p-12 lg:p-16 flex flex-col justify-center">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-black uppercase tracking-tighter mb-6">
              Stay Connected to the <span className="text-[#2DD4BF]">Network</span>
            </h2>
            <p className="text-neutral-300 text-lg mb-10 max-w-md leading-relaxed font-medium">
              Your expertise is our foundation. Join the network to mentor the current batch, access the alumni portal, and collaborate on next-gen projects.
            </p>

            <ul className="space-y-4">
              {[
                "Quarterly Newsletter",
                "Mentorship Opportunities",
                "Exclusive Networking Opportunity"
              ].map((item, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0.4, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.28, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3"
                >
                  {/* #8 Checkmark draw: circle closes then tick draws inside */}
                  <div className="flex-shrink-0 flex justify-center items-center w-6 h-6 rounded-full bg-[#2DD4BF]/10 text-[#2DD4BF]">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <motion.circle
                        cx="12"
                        cy="12"
                        r="9.5"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.32, delay: i * 0.05, ease: "easeOut" }}
                      />
                      <motion.path
                        d="M8.5 12.5l2.5 2.5 4.5-5"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.24, delay: i * 0.05 + 0.16, ease: "easeOut" }}
                      />
                    </svg>
                  </div>
                  <span className="text-neutral-200 font-medium text-sm">{item}</span>
                </motion.li>
              ))}
            </ul>
          </div>

          <div className="p-8 md:p-12 lg:p-16 bg-[#0E0E0E] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col justify-center">
            <form onSubmit={handleSubmit} noValidate className="space-y-5 max-w-sm mx-auto w-full">
              <input type="text" name="botField" value={formData.botField} onChange={handleChange} className="hidden" tabIndex={-1} autoComplete="off" />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="alumni-firstName" className="text-xs text-neutral-300 font-medium ml-1 block">First Name *</label>
                  <input
                    id="alumni-firstName"
                    type="text" name="firstName" required autoComplete="given-name"
                    aria-invalid={!!fieldErrors.firstName}
                    value={formData.firstName} onChange={handleChange} disabled={status === 'loading'}
                    className={inputBaseClass(fieldErrors.firstName)}
                    placeholder="First Name"
                  />
                  {fieldErrors.firstName && <p className="text-red-400 text-[11px] ml-2">{fieldErrors.firstName}</p>}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="alumni-lastName" className="text-xs text-neutral-300 font-medium ml-1 block">Last Name *</label>
                  <input
                    id="alumni-lastName"
                    type="text" name="lastName" required autoComplete="family-name"
                    aria-invalid={!!fieldErrors.lastName}
                    value={formData.lastName} onChange={handleChange} disabled={status === 'loading'}
                    className={inputBaseClass(fieldErrors.lastName)}
                    placeholder="Last Name"
                  />
                  {fieldErrors.lastName && <p className="text-red-400 text-[11px] ml-2">{fieldErrors.lastName}</p>}
                </div>
              </div>

              {/* Tip 17: Format hint upfront */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between px-1">
                  <label htmlFor="alumni-email" className="text-xs text-neutral-300 font-medium">Email *</label>
                  <span className="text-[11px] text-neutral-400">name@domain.com</span>
                </div>
                <input
                  id="alumni-email"
                  type="email" name="email" required autoComplete="email"
                  aria-invalid={!!fieldErrors.email}
                  value={formData.email} onChange={handleChange} disabled={status === 'loading'}
                  className={inputBaseClass(fieldErrors.email)}
                  placeholder="you@company.com"
                />
                {fieldErrors.email && <p className="text-red-400 text-[11px] ml-2">{fieldErrors.email}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="alumni-role" className="text-xs text-neutral-300 font-medium ml-1 block">Current Role *</label>
                  <input
                    id="alumni-role"
                    type="text" name="role" required autoComplete="organization-title"
                    aria-invalid={!!fieldErrors.role}
                    value={formData.role} onChange={handleChange} disabled={status === 'loading'}
                    className={inputBaseClass(fieldErrors.role)}
                    placeholder="Senior Engineer"
                  />
                  {fieldErrors.role && <p className="text-red-400 text-[11px] ml-2">{fieldErrors.role}</p>}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="alumni-company" className="text-xs text-neutral-300 font-medium ml-1 block">Company *</label>
                  <input
                    id="alumni-company"
                    type="text" name="company" required autoComplete="organization"
                    aria-invalid={!!fieldErrors.company}
                    value={formData.company} onChange={handleChange} disabled={status === 'loading'}
                    className={inputBaseClass(fieldErrors.company)}
                    placeholder="Google"
                  />
                  {fieldErrors.company && <p className="text-red-400 text-[11px] ml-2">{fieldErrors.company}</p>}
                </div>
              </div>

              {/* Tip 15 (Mark optional fields) & Tip 17 (Upfront batch format hint) */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between px-1">
                    <label htmlFor="alumni-batch" className="text-xs text-neutral-300 font-medium">Batch *</label>
                    <span className="text-[11px] text-neutral-400">e.g. K20</span>
                  </div>
                  <input
                    id="alumni-batch"
                    type="text" name="batch" required
                    aria-invalid={!!fieldErrors.batch}
                    value={formData.batch} onChange={handleChange} disabled={status === 'loading'}
                    className={inputBaseClass(fieldErrors.batch)}
                    placeholder="K20"
                  />
                  {fieldErrors.batch && <p className="text-red-400 text-[11px] ml-2">{fieldErrors.batch}</p>}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="alumni-linkedin" className="text-xs text-neutral-300 font-medium ml-1 block">
                    LinkedIn URL <span className="text-neutral-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="alumni-linkedin"
                    type="url" name="linkedin" autoComplete="url"
                    value={formData.linkedin} onChange={handleChange} disabled={status === 'loading'}
                    className={inputBaseClass()}
                    placeholder="https://linkedin.com/in/..."
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between px-1">
                  <label htmlFor="alumni-photoUrl" className="text-xs text-neutral-300 font-medium">
                    Photo URL <span className="text-neutral-400 font-normal">(optional)</span>
                  </label>
                  <span className="text-[11px] text-neutral-400">Drive or image link</span>
                </div>
                <input
                  id="alumni-photoUrl"
                  type="url" name="photoUrl"
                  value={formData.photoUrl} onChange={handleChange} disabled={status === 'loading'}
                  className={inputBaseClass()}
                  placeholder="https://drive.google.com/..."
                />
              </div>

              {status === 'error' && (
                <p role="alert" className="text-red-400 text-xs font-medium text-center">{errorMessage}</p>
              )}

              {/* #6 Button to progress + #3 Magnetic CTA + #8 Checkmark draw */}
              <div className="pt-2">
                <AnimatePresence mode="wait" initial={false}>
                  {status === 'loading' ? (
                    <motion.div
                      key="progress-bar"
                      initial={{ opacity: 0, scaleY: 1.6, scaleX: 0.96 }}
                      animate={{ opacity: 1, scaleY: 1, scaleX: 1, transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] } }}
                      exit={{ opacity: 0, scaleY: 1.3, transition: { duration: 0.12 } }}
                      className="w-full py-5 px-1 flex flex-col items-center gap-2"
                      role="status"
                      aria-label="Submitting profile"
                    >
                      <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          initial={{ width: '8%' }}
                          animate={{ width: '88%' }}
                          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-[#2DD4BF] shadow-[0_0_16px_rgba(45,212,191,0.6)]"
                        />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-300">
                        Submitting Profile...
                      </span>
                    </motion.div>
                  ) : (
                    <MagneticWrap className="w-full block">
                      {(labelStyle) => (
                        <button
                          type="submit"
                          className={`w-full py-4 rounded-full font-black uppercase tracking-widest text-xs transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer active:scale-x-[1.02] active:scale-y-[0.97] ${
                            status === 'success'
                              ? 'bg-[#2DD4BF] text-[#080808] animate-confirm-pulse shadow-[0_0_30px_rgba(45,212,191,0.5)]'
                              : 'bg-white text-[#080808] hover:bg-[#2DD4BF] hover:shadow-[0_0_30px_rgba(45,212,191,0.5)]'
                          }`}
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {status === 'success' ? (
                              <motion.span
                                key="success"
                                initial={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
                                animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.18 } }}
                                exit={{ opacity: 0, scale: 0.9, filter: "blur(4px)", transition: { duration: 0.09 } }}
                                className="inline-flex items-center gap-2"
                              >
                                {/* #8 Checkmark draw: circle closes then tick draws */}
                                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                  <motion.circle
                                    cx="12"
                                    cy="12"
                                    r="9.5"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 0.26, ease: "easeOut" }}
                                  />
                                  <motion.path
                                    d="M8.5 12.5l2.5 2.5 4.5-5"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 0.22, delay: 0.16, ease: "easeOut" }}
                                  />
                                </svg>
                                Profile Submitted
                              </motion.span>
                            ) : (
                              <motion.span
                                key="idle"
                                style={labelStyle}
                                initial={{ opacity: 0, scale: 0.92, filter: "blur(4px)" }}
                                animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.16 } }}
                                exit={{ opacity: 0, scale: 0.92, filter: "blur(4px)", transition: { duration: 0.08 } }}
                                className="inline-block"
                              >
                                Join Alumni Network
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </button>
                      )}
                    </MagneticWrap>
                  )}
                </AnimatePresence>
              </div>

              {status === 'success' && (
                <motion.p
                  role="status"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-[#2DD4BF] text-xs font-semibold text-center"
                >
                  Registration submitted successfully! We&apos;ll verify and add your profile soon.
                </motion.p>
              )}
            </form>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
