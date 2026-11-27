import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Rows3 } from 'lucide-react';
import { EditableText } from '../admin/EditableText';
import { EditableImage } from '../admin/EditableImage';
import { ImageGroup } from '../admin/ImageGroup';
import { LayoutButton, MoveButtons, useItemOrder, useLayoutFlag } from '../admin/ordering';
import type { ModuleType, ProjectModule } from '../../lib/project-modules';
import * as type from '../../lib/type';

type ModuleRendererProps = {
  projectId: string;
  module: ProjectModule;
};

function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
    >
      {children}
    </motion.div>
  );
}

const GRID: Record<number, string> = {
  2: 'grid grid-cols-1 md:grid-cols-2 gap-8',
  3: 'grid grid-cols-1 md:grid-cols-3 gap-8',
};

/** Cards numbered 1..count that can be swapped around. */
function Cards({
  base,
  count,
  className,
  render,
}: {
  base: string;
  count: number;
  className: string;
  render: (n: string) => ReactNode;
}) {
  const ids = Array.from({ length: count }, (_, i) => String(i + 1));
  const { order, move } = useItemOrder(`${base}.order`, ids);
  return (
    <ImageGroup groupKey={base}>
      <Reveal className={className}>
        {order.map((n, i) => (
          <div key={n} className="flex min-w-0 flex-col">
            <MoveButtons index={i} total={order.length} onMove={(d) => move(n, d)} />
            {render(n)}
          </div>
        ))}
      </Reveal>
    </ImageGroup>
  );
}

function NumberedList({ base, k }: { base: string; k: (s: string) => string }) {
  const { order, move } = useItemOrder(`${base}.order`, ['1', '2', '3']);
  return (
    <div className="flex w-full flex-col divide-y divide-[#E0E0E0]">
      {order.map((n, i) => (
        <div key={n} className="py-6 first:pt-0 last:pb-0">
          <MoveButtons index={i} total={order.length} onMove={(d) => move(n, d)} />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:gap-4">
            <div className="flex flex-col justify-center">
              <EditableText
                contentKey={k(`number-${n}`)}
                defaultValue={`0${n}`}
                as="span"
                className="mb-1 block text-[#1F7A85]"
                style={type.eyebrow}
              />
              <EditableText
                contentKey={k(`label-${n}`)}
                defaultValue=""
                placeholder="항목 이름"
                as="h3"
                className="text-[#1A1A1A]"
                style={type.itemTitle}
              />
            </div>
            <div className="flex items-center">
              <EditableText
                contentKey={k(`desc-${n}`)}
                defaultValue=""
                placeholder="설명을 입력하세요"
                as="p"
                multiline
                className="w-full text-[#4A4A4A]"
                style={type.bodySmall}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TargetDiagram({ base, k, folder }: ModuleParts) {
  const layout = useLayoutFlag(k('layout'), 'stack');
  const side = layout.value === 'side';
  return (
    <Reveal>
      <div className="mb-4 flex justify-end">
        <LayoutButton icon={Rows3} onClick={() => layout.set(side ? 'stack' : 'side')}>
          {side ? '이미지를 위로' : '이미지를 왼쪽으로'}
        </LayoutButton>
      </div>
      <div
        className={
          side
            ? 'grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-0'
            : 'flex flex-col gap-8'
        }
      >
        <div
          className={`flex items-center justify-center ${
            side ? 'md:border-r md:border-[#E0E0E0] md:pr-8' : ''
          }`}
        >
          <div className="w-full">
            <EditableImage
              contentKey={k('image')}
              defaultSrc=""
              className={`mx-auto w-full object-contain ${side ? 'max-w-[280px]' : 'max-w-[360px]'}`}
              folder={folder}
            />
          </div>
        </div>
        <div className={side ? 'md:pl-8' : ''}>
          <NumberedList base={base} k={k} />
        </div>
      </div>
    </Reveal>
  );
}

function TextImageSplit({ k, folder }: ModuleParts) {
  const flip = useLayoutFlag(k('flip'), 'off');
  const flipped = flip.value === 'on';
  return (
    <Reveal>
      <div className="mb-4 flex justify-end">
        <LayoutButton onClick={() => flip.set(flipped ? 'off' : 'on')}>좌우 바꾸기</LayoutButton>
      </div>
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className={`flex min-w-0 flex-col ${flipped ? 'md:order-2' : ''}`}>
          <EditableText
            contentKey={k('title')}
            defaultValue=""
            placeholder="소제목"
            as="h3"
            className="mb-4 text-[#1A1A1A]"
            style={type.subTitle}
          />
          <EditableText
            contentKey={k('body')}
            defaultValue=""
            placeholder="설명을 입력하세요"
            as="div"
            multiline
            className="text-[#4A4A4A]"
            style={type.body}
          />
        </div>
        <div className="min-w-0">
          <EditableImage
            contentKey={k('image')}
            defaultSrc=""
            className="aspect-[4/3] w-full object-cover"
            folder={folder}
            sizes="(max-width: 768px) 100vw, 600px"
          />
        </div>
      </div>
    </Reveal>
  );
}

type ModuleParts = { base: string; k: (s: string) => string; folder: string };

export function ModuleRenderer({ projectId, module }: ModuleRendererProps) {
  const base = `projects.${projectId}.modules.${module.id}`;
  const k = (suffix: string) => `${base}.${suffix}`;
  const folder = `portfolio/${projectId}/modules/${module.id}`;
  const parts = { base, k, folder };
  const kind: ModuleType = module.type;

  const captionText = (key: string, centered = false) => (
    <EditableText
      contentKey={k(key)}
      defaultValue=""
      placeholder="설명 (선택)"
      as="p"
      className={`mt-3 text-[#6B6B6B] ${centered ? 'text-center' : ''}`}
      style={type.caption}
    />
  );

  const image = (key: string, className: string) => (
    <EditableImage
      contentKey={k(key)}
      defaultSrc=""
      className={className}
      folder={folder}
    />
  );

  switch (kind) {
    case 'heading':
      return (
        <Reveal>
          <EditableText
            contentKey={k('title')}
            defaultValue=""
            placeholder="섹션 제목"
            as="h2"
            className="mb-4 text-[#1A1A1A]"
            style={type.sectionLabel}
          />
          <div className="h-px w-full bg-[#E0E0E0]" />
        </Reveal>
      );

    case 'text':
      return (
        <Reveal>
          <EditableText
            contentKey={k('body')}
            defaultValue=""
            placeholder="여기에 내용을 작성하세요"
            as="div"
            multiline
            className="max-w-3xl text-[#1A1A1A]"
            style={type.body}
          />
        </Reveal>
      );

    case 'image':
      return (
        <Reveal>
          {image('image', 'w-full max-w-4xl mx-auto aspect-[4/3] object-cover')}
          {captionText('caption', true)}
        </Reveal>
      );

    case 'full-image':
      return <Reveal>{image('image', 'w-full aspect-[21/9] object-cover')}</Reveal>;

    case 'image-grid-2':
    case 'image-grid-3': {
      const count = kind === 'image-grid-2' ? 2 : 3;
      return (
        <Cards
          base={base}
          count={count}
          className={GRID[count]}
          render={(n) => (
            <>
              {image(
                `image-${n}`,
                `w-full object-cover ${count === 2 ? 'aspect-[4/3]' : 'aspect-square'}`
              )}
              {captionText(`caption-${n}`)}
            </>
          )}
        />
      );
    }

    case 'image-text-2':
    case 'image-text-3': {
      const count = kind === 'image-text-2' ? 2 : 3;
      return (
        <Cards
          base={base}
          count={count}
          className={GRID[count]}
          render={(n) => (
            <>
              <div className="mb-5">{image(`image-${n}`, 'w-full aspect-[1/0.85] object-cover')}</div>
              <EditableText
                contentKey={k(`title-${n}`)}
                defaultValue=""
                placeholder={`제목 ${n}`}
                as="h3"
                className="mb-2 text-[#1A1A1A]"
                style={type.itemTitle}
              />
              <EditableText
                contentKey={k(`body-${n}`)}
                defaultValue=""
                placeholder="설명을 입력하세요"
                as="p"
                multiline
                className="text-[#4A4A4A]"
                style={type.bodySmall}
              />
            </>
          )}
        />
      );
    }

    case 'image-details-3':
      return (
        <Cards
          base={base}
          count={3}
          className={GRID[3]}
          render={(n) => (
            <>
              <div className="mb-5">{image(`image-${n}`, 'w-full object-contain')}</div>
              <EditableText
                contentKey={k(`eyebrow-${n}`)}
                defaultValue=""
                placeholder="라벨"
                as="span"
                className="mb-1 block text-[#1F7A85]"
                style={type.eyebrow}
              />
              <EditableText
                contentKey={k(`title-${n}`)}
                defaultValue=""
                placeholder="큰 제목"
                as="h3"
                className="mb-3 text-[#1A1A1A]"
                style={type.subTitle}
              />
              <div className="mb-3 h-px w-8 bg-[#E0E0E0]" />
              <EditableText
                contentKey={k(`body-${n}`)}
                defaultValue=""
                placeholder={'항목을 한 줄에 하나씩'}
                as="div"
                multiline
                className="text-[#4A4A4A]"
                style={type.bodySmall}
              />
            </>
          )}
        />
      );

    case 'image-mosaic-3':
      return (
        <ImageGroup groupKey={base}>
          <Reveal className="grid grid-cols-12 gap-4">
            <div className="col-span-12 min-w-0 md:col-span-7">
              {image('image-1', 'w-full object-cover aspect-[16/10]')}
            </div>
            <div className="col-span-12 min-w-0 md:col-span-5">
              {image('image-2', 'w-full object-cover aspect-[16/10]')}
            </div>
            <div className="col-span-12 min-w-0">
              {image('image-3', 'w-full object-cover aspect-[21/9]')}
            </div>
          </Reveal>
        </ImageGroup>
      );

    case 'dual-image':
      return (
        <Cards
          base={base}
          count={2}
          className={`${GRID[2]} items-end`}
          render={(n) => (
            <>
              {image(`image-${n}`, 'w-full object-contain')}
              {captionText(`caption-${n}`, true)}
            </>
          )}
        />
      );

    case 'eyebrow-title':
      return (
        <Reveal>
          <EditableText
            contentKey={k('eyebrow')}
            defaultValue=""
            placeholder="작은 라벨"
            as="p"
            className="mb-3 text-[#1F7A85]"
            style={type.eyebrow}
          />
          <EditableText
            contentKey={k('title')}
            defaultValue=""
            placeholder="큰 제목을 입력하세요"
            as="h3"
            className="text-[#1A1A1A]"
            style={type.display}
          />
        </Reveal>
      );

    case 'numbered-list-3':
      return (
        <Reveal>
          <NumberedList base={base} k={k} />
        </Reveal>
      );

    case 'text-image-split':
      return <TextImageSplit {...parts} />;

    case 'target-diagram':
      return <TargetDiagram {...parts} />;

    default:
      return null;
  }
}
