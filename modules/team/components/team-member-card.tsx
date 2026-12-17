'use client';

import { motion } from 'framer-motion';
import { FiInstagram, FiMail, FiLinkedin } from 'react-icons/fi';
import Image from 'next/image';

interface TeamMemberCardProps {
  member: {
    name: string;
    role: string;
    photo: string;
    social: {
      instagram?: string;
      gmail?: string;
      linkedin?: string;
    };
    objectPosition?: string;
    zoom?: number;
  };
  priority?: boolean;
}

export const TeamMemberCard = ({ member, priority }: TeamMemberCardProps) => {
  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group h-full"
    >
      <div className="relative h-full overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#090909]/90 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] transition-all duration-200 hover:shadow-[0_35px_90px_-20px_rgba(45,212,191,0.28)] hover:border-[#2DD4BF]/35">
        <div className="relative h-full overflow-hidden">
          <div className="relative aspect-4/5 overflow-hidden shimmer-surface">
            <div
              className="absolute inset-0 transition-transform duration-700"
              style={{
                transform: member.zoom ? `scale(${member.zoom})` : 'none',
                transformOrigin: member.objectPosition || 'center center'
              }}
            >
              <Image
                src={member.photo}
                alt={`${member.name} — ${member.role}`}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
                style={{ objectPosition: member.objectPosition || 'center center' }}
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                priority={priority}
              />
            </div>
            {/* Stronger bottom contrast scrim for readable white text */}
            <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/40 to-transparent pointer-events-none" />

            <div className="absolute inset-x-0 bottom-0 px-2 min-[530px]:px-4 pb-3 min-[530px]:pb-4 pt-16 min-[530px]:pt-20">
              <div className="-translate-y-2 lg:translate-y-4 transition-transform duration-200 lg:group-hover:-translate-y-2 lg:group-focus-within:-translate-y-2">
                <h3 className="text-[14px] min-[530px]:text-lg md:text-xl font-black text-white tracking-tight leading-tight">{member.name}</h3>
                <p className="text-[10px] min-[530px]:text-xs md:text-sm text-neutral-300 mt-1">{member.role}</p>
              </div>
              <div className="mt-2 min-[530px]:mt-5 flex items-center justify-center gap-1 min-[530px]:gap-3 opacity-100 translate-y-0 lg:opacity-0 lg:translate-y-4 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 lg:group-focus-within:opacity-100 lg:group-focus-within:translate-y-0 transition-all duration-200 delay-[40ms]">
                {member.social.instagram && (
                  <a
                    href={member.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on Instagram`}
                    className="inline-flex h-8 w-8 min-[530px]:h-11 min-[530px]:w-11 items-center justify-center rounded-xl min-[530px]:rounded-2xl border border-white/15 bg-black/40 text-white transition-all duration-200 hover:border-[#2DD4BF]/50 hover:bg-[#2DD4BF]/20 hover:text-[#2DD4BF]"
                  >
                    <FiInstagram size={18} className="scale-75 min-[530px]:scale-100" />
                  </a>
                )}
                {member.social.linkedin && (
                  <a
                    href={member.social.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on LinkedIn`}
                    className="inline-flex h-8 w-8 min-[530px]:h-11 min-[530px]:w-11 items-center justify-center rounded-xl min-[530px]:rounded-2xl border border-white/15 bg-black/40 text-white transition-all duration-200 hover:border-[#2DD4BF]/50 hover:bg-[#2DD4BF]/20 hover:text-[#2DD4BF]"
                  >
                    <FiLinkedin size={18} className="scale-75 min-[530px]:scale-100" />
                  </a>
                )}
                {member.social.gmail && (
                  <a
                    href={`mailto:${member.social.gmail}`}
                    aria-label={`Email ${member.name}`}
                    className="inline-flex h-8 w-8 min-[530px]:h-11 min-[530px]:w-11 items-center justify-center rounded-xl min-[530px]:rounded-2xl border border-white/15 bg-black/40 text-white transition-all duration-200 hover:border-[#2DD4BF]/50 hover:bg-[#2DD4BF]/20 hover:text-[#2DD4BF]"
                  >
                    <FiMail size={18} className="scale-75 min-[530px]:scale-100" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
