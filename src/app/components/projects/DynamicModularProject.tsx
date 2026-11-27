import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Rows3 } from 'lucide-react';
import { ProjectDetailTemplate } from './ProjectDetailTemplate';
import { EditableText } from '../admin/EditableText';
import { EditableImage } from '../admin/EditableImage';
import { ImageGroup } from '../admin/ImageGroup';
import { LayoutButton, MoveButtons, useItemOrder, useLayoutFlag } from '../admin/ordering';
import * as type from '../../lib/type';

const PROJECT_ID = 'dynamic-modular';
const FOLDER = 'portfolio/dynamic-modular';
const k = (suffix: string) => `projects.${PROJECT_ID}.${suffix}`;
// Defaults come from the printed portfolio; admin uploads replace them.
const book = (name: string) => `/work/dynamic-modular/${name}.webp`;

const targetItems: Record<string, { label: string; desc: string }> = {
  '01': {
    label: '스타트업',
    desc: '성장 추세를 반영하는 유연한 실험 플랫폼이 필요한 사용자들로 실험실·회의실·클린룸 등 다양한 기능을 활용할 수 있는 유연성이 필요한 자들을 의미합니다.',
  },
  '02': {
    label: '전문 연구원',
    desc: '기술 교류, 공동 연구, 교육, 경험을 통해 공간에 참여하는 사용자. 여기에는 외부 전문가와 교육 기관이 포함됩니다.',
  },
  '03': {
    label: '정부, 투자자',
    desc: '기술 역량과 협업 흐름을 이해하고 지원하는 투자자, 정부 기관, 운영 조직 등을 포함합니다.',
  },
};

const unitItems: Record<string, { image: string; label: string; desc: string }> = {
  unit1: {
    image: book('unit-1'),
    label: '1. 실험실 UNIT',
    desc: '큰 테이블과 여섯 개의 의자, 실험 장비가 배치되어 연구를 위한 실험을 수행할 수 있는 실험실 단위 공간입니다.',
  },
  unit2: {
    image: book('unit-2'),
    label: '2. 연구실 UNIT',
    desc: '연구에 필요한 데이터를 조사하는 단위로, 책상 하나, 컴퓨터 네 대, 책장 두 개로 구성됩니다.',
  },
  unit3: {
    image: book('unit-3'),
    label: '3. 다목적 UNIT',
    desc: '여러 용도로 사용할 수 있으며 변형이 가능한 단위입니다. 예를 들어 휴식 공간, 전시 공간, 회의실 등으로 활용할 수 있습니다.',
  },
};

const commonRooms = ['Office space', 'Storage', 'Break room', 'Rest room'];

const floorItems: Record<string, { image: string; floor: string; rooms: string[] }> = {
  floor5: {
    image: book('floor-5f'),
    floor: '5F',
    rooms: [...commonRooms, 'Research lab module ×8'],
  },
  floor6: {
    image: book('floor-6f'),
    floor: '6F',
    rooms: [
      ...commonRooms,
      'Research lab module ×1',
      'Laboratory module ×5',
      'Multipurpose module ×2',
    ],
  },
  floor7: {
    image: book('floor-7f'),
    floor: '7F',
    rooms: [...commonRooms, 'Research lab module ×2', 'Multipurpose module ×6'],
  },
};

const renderItems: Record<string, { image: string; alt: string }> = {
  image1: { image: book('render-6f-lounge'), alt: '3D 렌더링 - 라운지' },
  image3: { image: book('render-7f-exhibition'), alt: '3D 렌더링 - 바이오 전시' },
  image2: { image: book('render-7f-seminar'), alt: '3D 렌더링 - 세미나' },
};

function Reveal({
  className,
  delay = 0,
  children,
}: {
  className?: string;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
}

function Heading({ id, label }: { id: string; label: string }) {
  return (
    <>
      <EditableText
        contentKey={k(`${id}.heading`)}
        defaultValue={label}
        as="h2"
        className="mb-4 block text-[#1A1A1A]"
        style={type.sectionLabel}
      />
      <div className="mb-10 h-px w-full bg-[#E0E0E0]" />
    </>
  );
}

function Overview() {
  const flip = useLayoutFlag(k('overview.flip'), 'off');
  const targetLayout = useLayoutFlag(k('target.layout'), 'stack');
  const flipped = flip.value === 'on';
  const side = targetLayout.value === 'side';
  const { order, move } = useItemOrder(k('target.order'), Object.keys(targetItems));

  return (
    <section>
      <div className="mb-4 flex flex-wrap justify-end gap-2 empty:hidden">
        <LayoutButton onClick={() => flip.set(flipped ? 'off' : 'on')}>
          Background · Target 자리 바꾸기
        </LayoutButton>
        <LayoutButton icon={Rows3} onClick={() => targetLayout.set(side ? 'stack' : 'side')}>
          {side ? 'Target 이미지를 위로' : 'Target 이미지를 왼쪽으로'}
        </LayoutButton>
      </div>

      <div className="grid grid-cols-1 gap-16 lg:grid-cols-10">
        <div className={`flex min-w-0 flex-col lg:col-span-4 ${flipped ? 'lg:order-2' : ''}`}>
          <Heading id="background" label="Background" />
          <Reveal className="mb-8 flex flex-1 items-center justify-center">
            <div className="w-full">
              <EditableImage
                contentKey={k('background.image')}
                defaultSrc={book('background-mask')}
                alt="마스크를 든 손"
                className="mx-auto w-full max-w-[240px] object-contain"
                folder={FOLDER}
                sizes="(max-width: 1024px) 100vw, 480px"
              />
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <EditableText
              contentKey={k('background.body')}
              defaultValue={
                '코로나19 이후, mRNA 백신 기술은 전 세계적으로 급속도로 발전하며 감염병 대응의 핵심 기술로 자리잡았습니다.\n각 상황의 요구에 따라 확장과 이전이 가능한 공간이 필요하며, 이를 위해 모듈식 건축 기법을 적용한 유연한 공간 설계를 제안합니다.'
              }
              as="p"
              multiline
              className="mb-6 text-[#1A1A1A]"
              style={{ ...type.body, fontSize: '15px' }}
            />
            <div className="h-px w-12 bg-[#5bc0cc]" />
          </Reveal>
        </div>

        <div className={`flex min-w-0 flex-col lg:col-span-6 ${flipped ? 'lg:order-1' : ''}`}>
          <Heading id="target" label="Target" />
          <div
            className={
              side
                ? 'grid flex-1 grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-0'
                : 'flex flex-1 flex-col'
            }
          >
            <Reveal
              className={`flex items-center justify-center ${
                side ? 'md:border-r md:border-[#E0E0E0] md:pr-6' : 'mb-8 flex-1'
              }`}
            >
              <div className="w-full">
                <EditableImage
                  contentKey={k('target.image')}
                  defaultSrc={book('target')}
                  alt="타겟 다이어그램"
                  className={`mx-auto w-full object-contain ${
                    side ? 'max-w-[240px]' : 'max-w-[300px]'
                  }`}
                  folder={FOLDER}
                  sizes="(max-width: 1024px) 100vw, 480px"
                />
              </div>
            </Reveal>

            <div className={`flex flex-col divide-y divide-[#E0E0E0] ${side ? 'md:pl-6' : ''}`}>
              {order.map((key, i) => (
                <Reveal key={key} delay={i * 0.08} className="py-5 first:pt-0 last:pb-0">
                  <MoveButtons index={i} total={order.length} onMove={(d) => move(key, d)} />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:gap-4">
                    <div className="flex flex-col justify-center">
                      <EditableText
                        contentKey={k(`target.items.${key}.number`)}
                        defaultValue={key}
                        as="span"
                        className="mb-1 block text-[#1F7A85]"
                        style={type.eyebrow}
                      />
                      <EditableText
                        contentKey={k(`target.items.${key}.label`)}
                        defaultValue={targetItems[key].label}
                        as="h3"
                        className="text-[#1A1A1A]"
                        style={type.itemTitle}
                      />
                    </div>
                    <div className="flex items-center">
                      <EditableText
                        contentKey={k(`target.items.${key}.desc`)}
                        defaultValue={targetItems[key].desc}
                        as="p"
                        multiline
                        className="w-full text-[#4A4A4A]"
                        style={type.bodySmall}
                      />
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Concept() {
  const flip = useLayoutFlag(k('concept.flip'), 'off');
  const flipped = flip.value === 'on';
  return (
    <section>
      <Heading id="concept" label="Concept" />
      <Reveal className="mb-12 md:mb-16">
        <EditableText
          contentKey={k('concept.eyebrow')}
          defaultValue="Core Concept"
          as="p"
          className="mb-3 text-[#1F7A85]"
          style={type.eyebrow}
        />
        <EditableText
          contentKey={k('concept.title')}
          defaultValue="레일 모듈식 유닛 설계"
          as="h3"
          className="text-[#1A1A1A]"
          style={type.display}
        />
      </Reveal>

      <div className="mb-4 flex justify-end empty:hidden">
        <LayoutButton onClick={() => flip.set(flipped ? 'off' : 'on')}>좌우 바꾸기</LayoutButton>
      </div>
      <ImageGroup groupKey={k('concept')}>
        <Reveal className="grid grid-cols-1 items-end gap-10 md:grid-cols-2 md:gap-6">
          <div className={`min-w-0 ${flipped ? 'md:order-2' : ''}`}>
            <EditableImage
              contentKey={k('concept.moduleRail.image')}
              defaultSrc={book('module-rail')}
              alt="모듈과 레일 시스템"
              className="mx-auto w-full object-contain"
              folder={FOLDER}
              sizes="(max-width: 768px) 100vw, 550px"
            />
            <EditableText
              contentKey={k('concept.moduleRail.caption')}
              defaultValue="Module & Rail System"
              as="p"
              className="mt-4 text-center text-[#6B6B6B]"
              style={type.caption}
            />
          </div>
          <div className={`min-w-0 ${flipped ? 'md:order-1' : ''}`}>
            <EditableImage
              contentKey={k('concept.unit.image')}
              defaultSrc={book('unit-elevator')}
              alt="유닛 입면"
              className="mx-auto w-4/5 object-contain md:w-3/5"
              folder={FOLDER}
              sizes="(max-width: 768px) 80vw, 340px"
            />
            <EditableText
              contentKey={k('concept.unit.caption')}
              defaultValue="Unit Elevation"
              as="p"
              className="mt-4 text-center text-[#6B6B6B]"
              style={type.caption}
            />
          </div>
        </Reveal>
      </ImageGroup>
    </section>
  );
}

function Units() {
  const { order, move } = useItemOrder(k('units.order'), Object.keys(unitItems));
  return (
    <section>
      <Heading id="units" label="Units" />
      <ImageGroup groupKey={k('units')}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {order.map((key, i) => (
            <Reveal key={key} delay={i * 0.1} className="flex min-w-0 flex-col">
              <MoveButtons index={i} total={order.length} onMove={(d) => move(key, d)} />
              <div className="mb-5">
                <EditableImage
                  contentKey={k(`units.${key}.image`)}
                  defaultSrc={unitItems[key].image}
                  alt={unitItems[key].label}
                  className="w-full object-cover object-top"
                  style={{ aspectRatio: '1 / 0.85' }}
                  folder={FOLDER}
                  sizes="(max-width: 768px) 100vw, 380px"
                />
              </div>
              <EditableText
                contentKey={k(`units.${key}.label`)}
                defaultValue={unitItems[key].label}
                as="h3"
                className="mb-2 text-[#1A1A1A]"
                style={type.itemTitle}
              />
              <EditableText
                contentKey={k(`units.${key}.desc`)}
                defaultValue={unitItems[key].desc}
                as="p"
                multiline
                className="text-[#4A4A4A]"
                style={type.bodySmall}
              />
            </Reveal>
          ))}
        </div>
      </ImageGroup>
    </section>
  );
}

function Combines() {
  return (
    <section>
      <Heading id="unitCombines" label="Unit Combines" />
      <Reveal>
        <EditableImage
          contentKey={k('unitCombines.image')}
          defaultSrc={book('combines-building')}
          alt="유닛 결합 다이어그램"
          className="mx-auto w-full object-contain"
          folder={FOLDER}
        />
      </Reveal>
    </section>
  );
}

function Floors() {
  const { order, move } = useItemOrder(k('floors.order'), Object.keys(floorItems));
  return (
    <section>
      <Heading id="floors" label="Floor Plans" />
      <ImageGroup groupKey={k('floors')}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {order.map((key, i) => (
            <Reveal key={key} delay={i * 0.1} className="flex min-w-0 flex-col">
              <MoveButtons index={i} total={order.length} onMove={(d) => move(key, d)} />
              <div className="mb-5">
                <EditableImage
                  contentKey={k(`floors.${key}.image`)}
                  defaultSrc={floorItems[key].image}
                  alt={`${floorItems[key].floor} 평면도`}
                  className="w-full object-contain"
                  folder={FOLDER}
                  sizes="(max-width: 768px) 100vw, 380px"
                />
              </div>
              <span className="mb-1 block text-[#1F7A85]" style={type.eyebrow}>
                Floor
              </span>
              <EditableText
                contentKey={k(`floors.${key}.name`)}
                defaultValue={floorItems[key].floor}
                as="h3"
                className="mb-3 text-[#1A1A1A]"
                style={type.subTitle}
              />
              <div className="mb-3 h-px w-8 bg-[#E0E0E0]" />
              <EditableText
                contentKey={k(`floors.${key}.rooms`)}
                defaultValue={floorItems[key].rooms.join('\n')}
                as="div"
                multiline
                className="text-[#4A4A4A]"
                style={{ ...type.bodySmall, lineHeight: 1.7 }}
              />
            </Reveal>
          ))}
        </div>
      </ImageGroup>
    </section>
  );
}

const RENDER_SLOTS = [
  { span: 'md:col-span-7', ratio: '16 / 10' },
  { span: 'md:col-span-5', ratio: '16 / 10' },
  { span: '', ratio: '21 / 9' },
];

function Renders() {
  const { order, move } = useItemOrder(k('renders.order'), Object.keys(renderItems));
  return (
    <section>
      <Heading id="renders" label="3D Renders" />
      <ImageGroup groupKey={k('renders')}>
        <div className="grid grid-cols-12 gap-4">
          {order.map((key, i) => (
            <Reveal
              key={key}
              delay={i * 0.1}
              className={`col-span-12 min-w-0 ${RENDER_SLOTS[i].span}`}
            >
              <MoveButtons index={i} total={order.length} onMove={(d) => move(key, d)} />
              <EditableImage
                contentKey={k(`renders.${key}`)}
                defaultSrc={renderItems[key].image}
                alt={renderItems[key].alt}
                className="w-full object-cover"
                style={{ aspectRatio: RENDER_SLOTS[i].ratio }}
                folder={FOLDER}
              />
            </Reveal>
          ))}
        </div>
      </ImageGroup>
    </section>
  );
}

export function DynamicModularProject() {
  return (
    <ProjectDetailTemplate
      projectId={PROJECT_ID}
      title="Dynamic Modular Bio-Incubation Center"
      subtitle="다이나믹 모듈러 바이오 인큐베이션 센터"
      category="Design Project"
      description="다이나믹 모듈러 바이오 인큐베이션 센터는 연구 목표, 실험 방법, 팀 구성에 따라 유연하게 변화할 수 있도록 설계되었습니다. 이 공간은 실험실, 사무실, 회의실, 커뮤니티 존과 같은 고정된 배치를 따르지 않습니다. 대신 필요에 따라 확장하거나 분리하고, 다시 통합할 수 있는 모듈형 구조와 레일 시스템으로 구성되어 연구 환경을 자유롭게 조정할 수 있습니다."
      heroImage={book('hero')}
      blocks={[
        { id: 'overview', label: 'Background · Target', node: <Overview /> },
        { id: 'concept', label: 'Concept', node: <Concept /> },
        { id: 'units', label: 'Units', node: <Units /> },
        { id: 'combines', label: 'Unit Combines', node: <Combines /> },
        { id: 'floors', label: 'Floor Plans', node: <Floors /> },
        { id: 'renders', label: '3D Renders', node: <Renders /> },
      ]}
    />
  );
}
