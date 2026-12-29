import type { ReactNode } from 'react';
import Legend from './Legend';

interface Props {
  title: ReactNode;
  children: ReactNode;
  legend?: boolean;
}

/** 모든 화면의 왼쪽 설명 칸 */
export default function Panel({ title, children, legend = true }: Props) {
  return (
    <section className="flex shrink-0 flex-col gap-5 p-5 lg:w-[23rem] lg:justify-between lg:overflow-y-auto lg:p-8">
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-[1.9rem] leading-[1.25] font-light tracking-tight text-balance lg:text-[2.5rem]">{title}</h1>
        <div className="flex max-w-prose flex-col gap-3 leading-relaxed">{children}</div>
      </div>
      {legend && <Legend />}
    </section>
  );
}
