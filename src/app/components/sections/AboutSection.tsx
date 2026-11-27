import { motion } from 'motion/react';
import { ImageIcon, Type } from 'lucide-react';
import { EditableText } from '../admin/EditableText';
import { EditableImage } from '../admin/EditableImage';
import { LayoutButton, useLayoutFlag } from '../admin/ordering';
import { ExperienceList } from '../ExperienceList';
import { ProjectModules } from '../project-modules/ProjectModules';
import { reflow } from '../../lib/cv';
import { FONT, sectionTitle } from '../../lib/type';

export function AboutSection() {
  const image = useLayoutFlag('about.layout.withImage', 'off');
  const flip = useLayoutFlag('about.layout.flip', 'off');
  const withImage = image.value === 'on';
  const flipped = flip.value === 'on';

  const nameBioBlock = (
    <div className="text-[#1A1A1A]">
      <EditableText
        contentKey="about.name"
        defaultValue="심정은 / Sim Jeong Eun"
        as="div"
        className="mb-4 block"
        style={{ fontFamily: FONT, fontWeight: 600, fontSize: '24px', lineHeight: 1.4 }}
      />
      <EditableText
        contentKey="about.bio"
        defaultValue={
          '아이디어를 현실로 구현하고, 공간으로 설계해 설득하는 디자이너입니다.\n\n공간디자인과 창업 경험을 바탕으로 기획, 실행, 협업의 전 과정을 다루며 사용자의 경험을 중심으로 한 공간을 만들어갑니다.'
        }
        as="div"
        multiline
        render={reflow}
        className="text-[#333]"
        style={{
          fontFamily: FONT,
          fontWeight: 400,
          fontSize: '16px',
          lineHeight: 1.9,
          whiteSpace: 'pre-line',
        }}
      />
    </div>
  );

  return (
    <section
      id="about"
      className="relative min-h-screen w-full bg-[#FAFAFA] px-6 py-16 sm:px-10 md:px-16 lg:px-32 lg:py-24"
    >
      <div className="mx-auto max-w-4xl">
        <motion.div
          className="mb-12 flex flex-wrap items-center justify-between gap-4"
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <EditableText
            contentKey="section.about.heading"
            defaultValue="About"
            as="h2"
            className="block text-[#1A1A1A]"
            style={sectionTitle}
          />
          <div className="flex flex-wrap gap-2 empty:hidden">
            <LayoutButton
              icon={withImage ? Type : ImageIcon}
              onClick={() => image.set(withImage ? 'off' : 'on')}
            >
              {withImage ? '사진 숨기기' : '사진 넣기'}
            </LayoutButton>
            {withImage && (
              <LayoutButton onClick={() => flip.set(flipped ? 'off' : 'on')}>
                사진 좌우 바꾸기
              </LayoutButton>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          // This block is taller than a phone screen, so reveal on first sight.
          viewport={{ once: true, amount: 'some' }}
        >
          {withImage ? (
            <div
              className={`grid grid-cols-1 items-start gap-8 md:gap-12 ${
                flipped
                  ? 'md:grid-cols-[1fr_minmax(220px,320px)]'
                  : 'md:grid-cols-[minmax(220px,320px)_1fr]'
              }`}
            >
              <div className={`w-full min-w-0 ${flipped ? 'md:order-2' : ''}`}>
                <EditableImage
                  contentKey="about.image"
                  defaultSrc=""
                  alt="심정은 프로필 사진"
                  className="mx-auto w-full max-w-[320px] rounded object-cover aspect-[3/4]"
                  folder="portfolio/about"
                  sizes="320px"
                />
              </div>
              <div className="min-w-0">{nameBioBlock}</div>
            </div>
          ) : (
            nameBioBlock
          )}

          <div className="pt-16">
            <EditableText
              contentKey="about.experience.heading"
              defaultValue="Education & Experience"
              as="h3"
              className="mb-6 block text-[#1A1A1A]"
              style={{ fontFamily: FONT, fontWeight: 600, fontSize: '24px', letterSpacing: '0.02em' }}
            />
            <ExperienceList />
          </div>

          <ProjectModules projectId="main-about" className="mt-16" />
        </motion.div>
      </div>
    </section>
  );
}
