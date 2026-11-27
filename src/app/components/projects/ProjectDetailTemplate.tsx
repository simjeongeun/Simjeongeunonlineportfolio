import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ImagePlus, Type } from 'lucide-react';
import { useNavigate } from 'react-router';
import { EditableText } from '../admin/EditableText';
import { EditableImage } from '../admin/EditableImage';
import { useContent } from '../../lib/content';
import { useAuth } from '../../lib/auth';
import { ProjectModules, type FixedBlock } from '../project-modules/ProjectModules';
import { FONT } from '../../lib/type';

interface ProjectDetailTemplateProps {
  projectId: string;
  title: string;
  subtitle: string;
  category: string;
  description?: string;
  heroImage?: string;
  /** Built-in sections of this project, shown with the added modules. */
  blocks?: FixedBlock[];
}

const PAGE_X = 'px-6 sm:px-10 md:px-16 lg:px-32';

export function ProjectDetailTemplate({
  projectId,
  title,
  subtitle,
  category,
  description,
  heroImage = '',
  blocks,
}: ProjectDetailTemplateProps) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { get, getRaw, save } = useContent();
  const k = (field: string) => `projects.${projectId}.${field}`;

  const layout = get(k('layout.style'), '');
  const heroSrc = getRaw(k('hero.image'), heroImage);
  const [brokenSrc, setBrokenSrc] = useState('');
  const hasHero = heroSrc.length > 0 && heroSrc !== brokenSrc;
  const hidden = layout === 'plain';
  // Visitors only get a hero when there is a picture; admins also see the empty
  // slot so they can fill it.
  const showSlot = !hidden && (hasHero || isAdmin);
  const titleOnImage = !hidden && hasHero;

  const currentTitle = getRaw(k('title'), title);
  useEffect(() => {
    const previous = document.title;
    document.title = `${currentTitle} | Sim Jeong Eun`;
    return () => {
      document.title = previous;
    };
  }, [currentTitle]);

  const goBack = () => {
    // Going back through history restores the scroll position on the list.
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate('/#work');
  };

  return (
    <motion.main
      className="relative min-h-screen w-full bg-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="fixed left-4 top-4 z-50 md:left-12 md:top-12">
        <button
          type="button"
          onClick={goBack}
          className="group flex cursor-pointer items-center gap-2 rounded-full border border-[#EEEEEE] bg-white/85 px-4 py-2 backdrop-blur-sm transition-colors hover:bg-[#F9F9F9] md:gap-3 md:px-6 md:py-3"
        >
          <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-1" />
          <span
            className="sr-only sm:not-sr-only"
            style={{ fontFamily: FONT, fontWeight: 500, fontSize: 14, letterSpacing: '0.05em' }}
          >
            Back to List
          </span>
        </button>
      </div>

      {isAdmin && (
        <div className="absolute right-4 top-4 z-50 md:right-12 md:top-12">
          <button
            type="button"
            onClick={() => save({ [k('layout.style')]: hidden ? 'hero' : 'plain' })}
            className="ed-chip shadow-sm"
          >
            {hidden ? <ImagePlus size={14} /> : <Type size={14} />}
            {hidden ? '메인 이미지 넣기' : '메인 이미지 숨기기'}
          </button>
        </div>
      )}

      {showSlot && (
        <div className="w-full">
          <EditableImage
            contentKey={k('hero.image')}
            defaultSrc={heroImage}
            alt={`${currentTitle} 메인 이미지`}
            className="w-full aspect-[4/3] sm:aspect-[16/9] md:aspect-[21/9] object-cover"
            folder={`portfolio/${projectId}`}
            priority
            sizes="100vw"
            onBroken={() => setBrokenSrc(heroSrc)}
            overlay={
              titleOnImage && (
                <div
                  className={`pointer-events-none absolute inset-x-0 bottom-0 z-[5] bg-gradient-to-t from-black/60 to-transparent pb-5 pt-16 md:pb-8 ${PAGE_X}`}
                >
                  <EditableText
                    contentKey={k('title')}
                    defaultValue={title}
                    as="h1"
                    className="pointer-events-auto text-left text-[22px] text-white sm:text-[28px] md:text-[36px] lg:text-[42px]"
                    style={{
                      fontFamily: FONT,
                      fontWeight: 700,
                      lineHeight: 1.25,
                      textShadow: '0 2px 8px rgba(0,0,0,0.35)',
                    }}
                  />
                </div>
              )
            }
          />
        </div>
      )}

      <div className={`${PAGE_X} pb-24 ${showSlot ? 'pt-12 md:pt-20' : 'pt-24 md:pt-36'}`}>
        <motion.header
          className="mb-16 md:mb-20"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <EditableText
            contentKey={k('category')}
            defaultValue={category}
            as="p"
            className="mb-3 text-[#6B6B6B]"
            style={{
              fontFamily: FONT,
              fontWeight: 500,
              fontSize: 13,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          />

          {!titleOnImage && (
            <EditableText
              contentKey={k('title')}
              defaultValue={title}
              as="h1"
              className="mb-3 text-[28px] text-[#1A1A1A] sm:text-[36px] md:text-[48px] lg:text-[56px]"
              style={{ fontFamily: FONT, fontWeight: 700, lineHeight: 1.2 }}
            />
          )}

          <EditableText
            contentKey={k('subtitle')}
            defaultValue={subtitle}
            placeholder="부제"
            as="p"
            className="mb-10 text-[16px] text-[#4A4A4A] md:text-[20px]"
            style={{ fontFamily: FONT, fontWeight: 400, lineHeight: 1.6 }}
          />

          <div className="max-w-3xl">
            <EditableText
              contentKey={k('description')}
              defaultValue={description ?? ''}
              placeholder="프로젝트 소개를 입력하세요"
              as="div"
              multiline
              className="text-[16px] text-[#1A1A1A] md:text-[17px]"
              style={{ fontFamily: FONT, fontWeight: 400, lineHeight: 1.9, whiteSpace: 'pre-line' }}
            />
          </div>
        </motion.header>

        <ProjectModules projectId={projectId} fixed={blocks} />
      </div>
    </motion.main>
  );
}
