import { motion } from 'motion/react';
import { Mail, Phone, type LucideIcon } from 'lucide-react';
import { EditableText } from '../admin/EditableText';
import { useAuth } from '../../lib/auth';
import { useContent } from '../../lib/content';
import { ContactSocialLinks } from '../ContactSocialLinks';
import { FONT, sectionTitle } from '../../lib/type';

const DEFAULT_EMAIL = 'simjeongeun@example.com';
const DEFAULT_PHONE = '+82 10-8432-5901';

function ContactRow({
  icon: Icon,
  contentKey,
  defaultValue,
  href,
}: {
  icon: LucideIcon;
  contentKey: string;
  defaultValue: string;
  href: (value: string) => string;
}) {
  const { isAdmin } = useAuth();
  const { getRaw } = useContent();
  const value = getRaw(contentKey, defaultValue).trim();
  if (!isAdmin && !value) return null;

  const text = (
    <EditableText
      contentKey={contentKey}
      defaultValue={defaultValue}
      layout={false}
      placeholder="연락처 입력"
      as="span"
      className="min-w-0 [overflow-wrap:anywhere]"
    />
  );
  const style = { fontFamily: FONT, fontWeight: 400, fontSize: '18px' };

  return (
    <div className="flex items-center gap-4">
      <Icon size={24} className="flex-shrink-0 text-[#0057FF]" />
      {isAdmin ? (
        // Not a link while editing, so a click edits instead of opening mail.
        <span className="min-w-0 text-[#1A1A1A]" style={style}>
          {text}
        </span>
      ) : (
        <a
          href={href(value)}
          className="min-w-0 py-1 text-[#1A1A1A] transition-colors duration-200 hover:text-[#0057FF]"
          style={style}
        >
          {text}
        </a>
      )}
    </div>
  );
}

export function ContactSection() {
  return (
    <section
      id="contact"
      className="relative min-h-[60vh] w-full bg-white px-6 py-16 sm:px-10 md:px-16 lg:px-32 lg:py-24"
    >
      <div className="mx-auto max-w-4xl">
        <motion.div
          className="mb-12"
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <EditableText
            contentKey="section.contact.heading"
            defaultValue="Contact"
            as="h2"
            className="block text-[#1A1A1A]"
            style={sectionTitle}
          />
        </motion.div>

        <motion.div
          className="space-y-6"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          viewport={{ once: true }}
        >
          <ContactRow
            icon={Mail}
            contentKey="contact.email"
            defaultValue={DEFAULT_EMAIL}
            href={(v) => `mailto:${v}`}
          />
          <ContactRow
            icon={Phone}
            contentKey="contact.phone"
            defaultValue={DEFAULT_PHONE}
            href={(v) => `tel:${v.replace(/[^\d+]/g, '')}`}
          />
          <ContactSocialLinks />
        </motion.div>
      </div>
    </section>
  );
}
