import type { ReactNode } from 'react';
import Legend from './Legend';

interface Props {
  title: ReactNode;
  children: ReactNode;
}

/** 모든 화면의 왼쪽 설명 칸 */
export default function Panel({ title, children }: Props) {
  return (
    <section className="flex shrink-0 flex-col gap-5 p-5 lg:w-[22rem] lg:justify-between lg:overflow-y-auto lg:p-8">
      <div className="flex flex-col gap-4">
        <h1 className="font-sign text-[2.125rem] leading-[1.15] text-balance lg:text-[2.75rem]">{title}</h1>
        <div className="flex max-w-prose flex-col gap-3 leading-relaxed">{children}</div>
      </div>
      <Legend />
    </section>
  );
}
