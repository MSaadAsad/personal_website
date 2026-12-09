import React from 'react';

type PostSummaryBoxProps = {
  claim: string;
  keyNumber: string;
  caveat: string;
  paperHref?: string;
};

export function PostSummaryBox({
  claim,
  keyNumber,
  caveat,
  paperHref = '/papers/looped-decision-models.pdf',
}: PostSummaryBoxProps) {
  return (
    <aside
      aria-label="Post summary"
      className="max-w-3xl mb-10 border-l-[6px] border-link-blue bg-concrete-300/70 px-6 py-5"
    >
      <dl className="space-y-3.5">
        <div>
          <dt className="font-mono text-[0.65rem] font-semibold uppercase tracking-wider text-concrete-700 mb-0.5">
            Claim
          </dt>
          <dd className="font-serif text-[18px] leading-[1.65] text-concrete-900">
            {claim}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[0.65rem] font-semibold uppercase tracking-wider text-concrete-700 mb-0.5">
            Key number
          </dt>
          <dd className="font-serif text-[18px] leading-[1.65] text-concrete-900">
            {keyNumber}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[0.65rem] font-semibold uppercase tracking-wider text-concrete-700 mb-0.5">
            Biggest caveat
          </dt>
          <dd className="font-serif text-[18px] leading-[1.65] text-concrete-900">
            {caveat}
          </dd>
        </div>
      </dl>
      <div className="mt-4 pt-3 border-t border-concrete-500/50 font-mono text-[0.7rem] text-concrete-700">
        <a
          href={paperHref}
          className="text-link-blue underline underline-offset-4 decoration-[#0000EE]/60 hover:decoration-[#0000EE]"
        >
          Read the working preprint PDF
        </a>
      </div>
    </aside>
  );
}
