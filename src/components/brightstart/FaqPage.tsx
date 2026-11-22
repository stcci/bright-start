import { useState } from 'react'
import { FAQS } from '@/data/brightstart'

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section
      aria-labelledby="faq-page-title"
      className="min-h-[calc(100vh-140px)] bg-[#f6f6f3] px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      <div className="mx-auto max-w-[720px]">
        {/* Centered STCCI-style Intro Header */}
        <header className="mb-9 text-center sm:mb-14">
          <h1
            id="faq-page-title"
            className="font-heading text-[36px] leading-[1.12] font-normal tracking-[-0.025em] text-[#17243a] sm:text-[48px] lg:text-[56px]"
          >
            Frequently
            <br />
            Asked Questions
          </h1>
        </header>

        {/* Simple Centered Pill Accordion List */}
        <div className="flex flex-col gap-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={item.q}
                className={`rounded-[28px] border transition-[background-color,border-color,box-shadow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isOpen
                    ? 'border-[#17243a]/10 bg-white shadow-[0_6px_20px_rgba(23,36,58,0.04)]'
                    : 'border-transparent bg-[#edece6] hover:bg-[#e7e5de]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${idx}`}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="bs-tactile flex min-h-[56px] w-full items-center justify-between gap-4 rounded-[28px] py-2 pr-2 pl-5 text-left sm:pl-6"
                >
                  <span className="font-sans text-[15px] leading-[1.4] font-medium text-[#17243a] sm:text-[17px]">
                    {item.q}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-[transform,background-color] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? 'rotate-45 bg-[#edece6]' : 'bg-white'
                    }`}
                  >
                    <span className="h-[1.5px] w-3 rounded-full bg-[#17243a]" />
                    <span className="absolute h-3 w-[1.5px] rounded-full bg-[#17243a]" />
                  </span>
                </button>

                <div
                  id={`faq-answer-${idx}`}
                  aria-hidden={!isOpen}
                  className={`bs-accordion-body ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="max-w-[620px] px-5 pt-1 pb-6 text-[14px] leading-[1.7] text-[#17243a]/75 sm:px-6">
                      <p>{item.a}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Quiet Contact Line */}
        <p className="mt-9 text-center text-[14px] leading-[1.7] text-[#17243a]/72 sm:mt-11">
          Still have questions?{' '}
          <a
            href="mailto:stcci.ghana@gmail.com"
            className="font-semibold text-[#f08a18] underline underline-offset-3 hover:text-[#e58d0b]"
          >
            Email our support team
          </a>{' '}
          or call{' '}
          <a
            href="tel:+233244694781"
            className="font-semibold text-[#f08a18] underline underline-offset-3 hover:text-[#e58d0b]"
          >
            +233 24 469 4781
          </a>
          .
        </p>
      </div>
    </section>
  )
}
