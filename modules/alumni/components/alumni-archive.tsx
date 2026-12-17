"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, RotateCcw } from "lucide-react";
import { NumberOdometer } from "@/modules/home/components/number-odometer";
import { MagneticWrap } from "@/modules/home/components/magnetic-button";

const LinkedinIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);


const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } }
};

const staggerChildren = {
  visible: { transition: { staggerChildren: 0.05 } }
};

export const alumniList = [

  // K21 Batch
  {
    name: "Honey Pradhan",
    image: "/images/alumni/Honey Pradhan_K21.jpg",
    role: "SWE",
    company: "Google",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/honey-pradhan-806678236"
  },
  {
    name: "Devansh Shukla",
    image: "/images/alumni/Devansh Shukla_K21.png",
    role: "Product Analytics",
    company: "Swiggy",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/devanshshukla"
  },
  {
    name: "Ankit Mishra",
    image: "/images/alumni/Ankit Mishra_K21.jpg",
    role: "ASE",
    company: "Qualcomm",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/ankit-mishra-904182229"
  },
  {
    name: "Gautam Bhaskar",
    image: "/images/alumni/Gautam Bhaskar_K21.jpg",
    role: "Flow & Methodology Engineer",
    company: "Infineon Technologies",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/gautam-bhaskar-47467a164"
  },
  {
    name: "Shreyansh Kumar",
    image: "/images/alumni/Shreyansh Kumar_K21.jpg",
    role: "Associate",
    company: "PwC India",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/shreyansh-kumar-49911b232"
  },
  {
    name: "Akshar Dubey",
    image: "/images/alumni/Akshar Dubey_K21.jpg",
    role: "Decision Analytics Associate",
    company: "ZS",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/akshar-dubey"
  },
  {
    name: "Shovic Dhar",
    image: "/images/alumni/Shovic Dhar_K21.jpg",
    role: "Associate",
    company: "ZS",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/shovic-dhar-992b66292"
  },
  // {
  //   name: "Jhil Kumari",
  //   image: "/images/alumni/Jhil Kumari_K21.jpg",
  //   role: "SWE",
  //   company: "Grid Dynamics",
  //   year: "K21 Batch",
  //   linkedin: "https://linkedin.com/in/jhil-kumari-347b0722b"
  // },
  {
    name: "Reyanul Abdin",
    image: "/images/alumni/Reyanul Abdin_K21.jpg",
    role: "Dev Ops",
    company: "Grid Dynamics",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/reyanul-abdin-832160231"
  },
  {
    name: "Harsh Verma",
    image: "/images/alumni/Harsh Verma_K21.jpg",
    role: "SDE",
    company: "Fastenel India",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/harsh-verma2025"
  },
  {
    name: "Anant Bharti",
    image: "/images/alumni/Anant Bharti_K21.png",
    role: "RnD Engineer",
    company: "Logic Fruit Technologies",
    year: "K21 Batch",
    linkedin: "https://linkedin.com/in/anant-bharti"
  },
  // K20 Batch
  {
    name: "Kajal Kiran",
    image: "/images/alumni/Kajal Kiran_K20.jpg",
    role: "SWE",
    company: "Intuit",
    year: "K20 Batch",
    linkedin: "https://linkedin.com/in/kajal-kiran-4a82b5217"
  },
  {
    name: "Souhardya Chatterjee",
    image: "/images/alumni/Souhardya Chatterjee_K20.jpg",
    role: "SMTS",
    company: "SiemensEDA",
    year: "K20 Batch",
    linkedin: "https://linkedin.com/in/souhardya-chatterjee-b2648b205"
  },
  {
    name: "Abhinav Anand",
    image: "/images/alumni/Abhinav Anand_K20.png",
    role: "Software Engineer",
    company: "TCS",
    year: "K20 Batch",
    linkedin: "https://linkedin.com/in/abhianand54"
  },
  {
    name: "Anshu Gaurav",
    image: "/images/alumni/Anshu Gaurav_K20.jpg",
    role: "Associate",
    company: "PwC India",
    year: "K20 Batch",
    linkedin: "https://linkedin.com/in/anshu-gaurav"
  },
  {
    name: "Nishant Biyani",
    image: "/images/alumni/Nishant Biyani_K20.jpg",
    role: "PhD Candidate",
    company: "Northeastern University",
    year: "K20 Batch",
    linkedin: "https://linkedin.com/in/nishant-biyani20"
  },
  {
    name: "Aryan Goel",
    image: "/images/alumni/Aryan Goel_K20.png",
    role: "Masters in Data Science",
    company: "UTS",
    year: "K20 Batch",
    linkedin: "https://linkedin.com/in/16aryan"
  },
  {
    name: "Soumak Nandi",
    image: "/images/alumni/Soumak Nandi_K20.jpg",
    role: "Research Assistant",
    company: "Holonyak Micro and Nanotechnology Lab",
    year: "K20 Batch",
    linkedin: "https://linkedin.com/in/soumak-nandi"
  },

  // K22 Batch
  {
    name: "Abhyuday Pandey",
    image: "/images/alumni/k22/Abhyuday Pandey_k22.jpg",
    role: "R&D Intern",
    company: "Logic Fruit Technologies",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/abhyuday-pandey-2302ad"
  },
  {
    name: "Keshav Agarwal",
    image: "/images/alumni/k22/Keshav Agarwal_k22.jpg",
    role: "SWE",
    company: "MightyBot",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/keshavagarwal0927"
  },
  {
    name: "Khushi Choudhary",
    image: "/images/alumni/k22/Khushi Choudhary_k22.png",
    role: "Software Engineer Intern",
    company: "MSCI Inc.",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/khushi-choudhary-a45078260"
  },
  {
    name: "Prashant Gautam",
    image: "/images/alumni/k22/Prashant Gautam-k22.jpg",
    role: "Frontend Developer Intern",
    company: "Vetty",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/prashant-gautam-b84532291"
  },
  {
    name: "Prem Kumar Lohani",
    image: "/images/alumni/k22/Prem Kumar Lohani_k22.png",
    role: "Intern",
    company: "Paytm",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/prem-kumar-lohani"
  },
  {
    name: "Ritik Raj",
    image: "/images/alumni/k22/Ritik Raj_k22.jpg",
    role: "SDE Intern",
    company: "Oracle",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/ritik-raj1875"
  },
  {
    name: "Sagun Patwari",
    image: "/images/alumni/k22/Sagun Patwari_k22.jpg",
    role: "SDE Intern",
    company: "Razorpay",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/sagun-patwari"
  },
  {
    name: "Sushant Gupta",
    image: "/images/alumni/k22/Sushant Gupta_k22.jpg",
    role: "Analyst (Intern)",
    company: "Miebach",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/sushant-gupta-0aab48255"
  },
  {
    name: "Ansh Aryan",
    image: "/images/alumni/k22/Ansh Aryan_k22.jpg",
    role: "Full Stack Developer",
    company: "Navodita Infotech",
    year: "K22 Batch",
    linkedin: "https://linkedin.com/in/ansh--aryan"
  },
  {
    name: "Harsh Ranjan",
    image: "/images/alumni/k22/Harsh Ranjan_k22.jpg",
    role: "Design and Verification Intern",
    company: "Semifront Technologies",
    year: "K22 Batch",
    linkedin: "https://www.linkedin.com/in/harsh-ranjan-65a16528a/"
  },
  {
    name: "Sahil Kumar",
    image: "/images/alumni/k22/Sahil Kumar_k22.jpg",
    role: "Graduate Engineer Trainee",
    company: "Reliance Industries Limited",
    year: "K22 Batch",
    linkedin: "https://www.linkedin.com/in/sahil-kumar-641220267/"
  },


  // K19 Batch
  {
    name: "Mahavadi Sri Shashank",
    image: "/images/alumni/k19/Mahavadi Sri Shashank_k19.jpg",
    role: "Senior Member of Technical Staff",
    company: "Siemens EDA",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/mahavadi-sri-shashank-a82ab3207"
  },
  {
    name: "Abhinav Pratap Singh",
    image: "/images/alumni/k19/Abhinav Pratap Singh_k19.png",
    role: "Software Engineer",
    company: "DP World",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/abhinav-pratap-singh-2357871b3"
  },
  {
    name: "Akshat Jain",
    image: "/images/alumni/k19/Akshat Jain_k19.png",
    role: "Senior Marketing Manager",
    company: "Star Union Dai-ichi Life Insurance",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/akshat-jain-0520"
  },
  {
    name: "Harshvardhan Agrawal",
    image: "/images/alumni/k19/Harshvardhan Agrawal_k19.jpg",
    role: "Salesforce Software Engineer",
    company: "OSI Digital",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/harshvardhanagrawal007"
  },
  {
    name: "Hemanshu Sogra",
    image: "/images/alumni/k19/Hemanshu Sogra_k19.jpg",
    role: "Senior Design Engineer",
    company: "NXP Semiconductors",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/hemanshu-sogra-111b551a2"
  },
  {
    name: "Kshitij Sharma",
    image: "/images/alumni/k19/Kshitij Sharma_k19.jpg",
    role: "SDE",
    company: "Amazon",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/kshitijsharma19"
  },
  {
    name: "Kumar Utkarsh",
    image: "/images/alumni/k19/kumar utkarsh_k19.jpg",
    role: "SDE-2",
    company: "Fastenal",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/kumar-utkarsh-02"
  },
  {
    name: "Pinki Kumari Munda",
    image: "/images/alumni/k19/PINKY KUMARI  MUNDA_k19.jpg",
    role: "SoC DFT Engineer",
    company: "NXP Semiconductors",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/pinky-kumari-munda-008741209"
  },
  {
    name: "Pranav Prakhar",
    image: "/images/alumni/k19/Pranav Prakhar_k19.jpg",
    role: "Applied Scientist",
    company: "Amazon",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/pranav-prakhar"
  },
  {
    name: "Rohan Sahana",
    image: "/images/alumni/k19/ROHAN SAHANA_k19.jpg",
    role: "IND Associate",
    company: "PwC India",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/rohan-sahana-10120"
  },
  {
    name: "Saket Mishra",
    image: "/images/alumni/k19/Saket Mishra_k19.jpg",
    role: "SDE",
    company: "Enquero",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/saketmishra21"
  },
  {
    name: "Subham Surana",
    image: "/images/alumni/k19/Subham Surana_k19.jpg",
    role: "Tech Consultant - Lead Software Engineer",
    company: "PwC India",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/subham-surana"
  },
  // {
  //   name: "Swapnil Goyal",
  //   image: "/images/alumni/k19/Swapnil Goyal_k19.jpg",
  //   role: "SDE III",
  //   company: "Walmart",
  //   year: "K19 Batch",
  //   linkedin: "https://linkedin.com/in/swapnil-goyal-1010"
  // },
  {
    name: "Vaibhav Mishra",
    image: "/images/alumni/k19/vaibhav mishra_k19.jpg",
    role: "Production Manager",
    company: "Britannia Industries Ltd",
    year: "K19 Batch",
    linkedin: "https://linkedin.com/in/vaibhav-mishra-"
  },
  // K17 Batch
  {
    name: "Bhavya",
    image: "/images/alumni/k17/Bhavya_K17.png",
    role: "Staff Engineer",
    company: "Synopsys Inc",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/pantam-bhavya-harika-3a88a916b/"
  },
  {
    name: "Dev Gupta",
    image: "/images/alumni/k17/Dev Gupta_K17.png",
    role: "Lead Design Engineer",
    company: "NXP Semiconductors",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/dev-g-gupta"
  },
  {
    name: "Himanshu Bhushan",
    image: "/images/alumni/k17/Himanshu Bhushan_K17.png",
    role: "Design Engineer",
    company: "eInfochips",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/himanshu-bhushan-736a6b19b"
  },
  {
    name: "Kushal Gella",
    image: "/images/alumni/k17/Kushal Gella_K17.png",
    role: "Senior SOC Verification Engineer",
    company: "NXP Semiconductors",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/kushalgella/"
  },
  {
    name: "Pradipta Ray",
    image: "/images/alumni/k17/Pradipta Ray_K17.jpg",
    role: "Staff Engineer",
    company: "FermionIC Design",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/raypradipta/"
  },
  {
    name: "Pratyush Agarwal",
    image: "/images/alumni/k17/Pratyush Agarwal_K17.png",
    role: "SSDE",
    company: "AMD",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/pratyush-agarwal-998599161/"
  },
  {
    name: "Raghav Charan",
    image: "/images/alumni/k17/Raghav Charan_K17.jpg",
    role: "Senior Consultant",
    company: "Deloitte",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/raghavcharan/"
  },
  {
    name: "Shreshth Gupta",
    image: "/images/alumni/k17/Shreshth Gupta_K17.jpg",
    role: "SBA",
    company: "Wishlink",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/shreshthgupta5/"
  },
  {
    name: "Tanmay Gupta",
    image: "/images/alumni/k17/Tanmay Gupta_K17.jpg",
    role: "Senior Project Engineer",
    company: "Wipro",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/tantheta/"
  },
  {
    name: "Vivek Basant",
    image: "/images/alumni/k17/Vivek Basant_K17.jpg",
    role: "Senior Lead Engineer",
    company: "Logic Fruit Technologies",
    year: "K17 Batch",
    linkedin: "https://linkedin.com/in/vivek-b-09201817b/"
  }
];

export function AlumniArchive() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [lastClearedQuery, setLastClearedQuery] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);

  const isSearchExpanded = searchFocused || searchQuery.length > 0;

  const filteredAlumni = alumniList.filter((alumni) =>
    alumni.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    alumni.year.toLowerCase().includes(searchQuery.toLowerCase()) ||
    alumni.company.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const displayedAlumni = filteredAlumni.slice(0, visibleCount);

  // Tip 12: Instant clear with Undo option instead of friction/confirm
  const handleClearSearch = () => {
    if (!searchQuery) return;
    setLastClearedQuery(searchQuery);
    setSearchQuery("");
  };

  const handleUndoClear = () => {
    if (!lastClearedQuery) return;
    setSearchQuery(lastClearedQuery);
    setLastClearedQuery(null);
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16 md:pt-8 md:pb-24">
      <motion.div
        animate="visible"
        variants={fadeUp}
        className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
      >
        <div className="space-y-4 max-w-2xl">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight">
            The <span className="text-[#2DD4BF]">Archive</span>
          </h2>
          <p className="text-neutral-300 text-lg md:text-xl font-medium leading-relaxed">
            Tracing the legacy of ECE Society excellence through decades of innovation.
          </p>
        </div>

        {/* #8 Search expand: smoothly expands on focus/query and slides icon comfortably */}
        <div className="flex flex-col items-end gap-2 w-full md:w-auto">
          <div
            className={`relative w-full transition-[width] duration-250 ease-[cubic-bezier(0.4,0,0.2,1)] ${
              isSearchExpanded ? "md:w-80 lg:w-96" : "md:w-56 lg:w-64"
            }`}
          >
            <Search
              className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-all duration-200 ${
                isSearchExpanded ? "left-4 text-[#2DD4BF]" : "left-4 text-neutral-400"
              }`}
            />
            <input
              type="text"
              aria-label="Search alumni by name, batch, or company"
              placeholder={isSearchExpanded ? "Search name, batch (e.g. K21), or company..." : "Search alumni..."}
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value) setLastClearedQuery(null);
              }}
              className="w-full bg-[#1A1A1A] border border-white/10 text-white placeholder:text-neutral-400 rounded-full py-3.5 pl-11 pr-11 focus:border-[#2DD4BF]/60 transition-colors text-sm"
            />
            <AnimatePresence mode="wait">
              {searchQuery && (
                <motion.button
                  key="clear-search"
                  type="button"
                  aria-label="Clear search query"
                  onClick={handleClearSearch}
                  initial={{ opacity: 0, scale: 0.75, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.15, ease: "easeOut" } }}
                  exit={{ opacity: 0, scale: 0.75, filter: "blur(4px)", transition: { duration: 0.08, ease: "easeIn" } }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between w-full px-2 text-xs text-neutral-400 min-h-[24px]">
            <span>
              Showing <NumberOdometer value={displayedAlumni.length} immediate className="text-neutral-200 font-semibold" /> of{' '}
              <NumberOdometer value={filteredAlumni.length} immediate className="text-neutral-200 font-semibold" /> alumni
            </span>
            {lastClearedQuery && !searchQuery && (
              <button
                type="button"
                onClick={handleUndoClear}
                className="inline-flex items-center gap-1.5 text-[#2DD4BF] hover:underline font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Undo clear
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Alumni Cards Grid — #6 Stage Focus + #10 Filter Collapse */}
      {displayedAlumni.length > 0 ? (
        <motion.div
          layout
          animate="visible"
          variants={staggerChildren}
          className="focus-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5"
        >
          <AnimatePresence mode="popLayout">
            {displayedAlumni.map((alumni) => (
              <motion.div
                key={alumni.name}
                layout
                variants={fadeUp}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }}
                exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.12, ease: "easeIn" } }}
                transition={{ layout: { duration: 0.24, ease: [0.4, 0, 0.2, 1] } }}
                className="group relative bg-[#1A1A1A] rounded-2xl border border-white/10 overflow-hidden hover:border-[#2DD4BF]/30 hover:shadow-[0_8px_30px_rgb(0,0,0,0.5)] transition-colors duration-200 ease-out flex flex-col"
              >
              <div className="relative w-full aspect-[4/3] sm:aspect-[5/4] md:aspect-[4/3] overflow-hidden shimmer-surface">
                <Image
                  src={alumni.image}
                  alt={alumni.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                  className="object-cover lg:group-hover:scale-105 transition-transform duration-500 ease-out"
                />
              </div>
              <div className="p-4 md:p-5 flex flex-col flex-grow">
                <div className="mb-3">
                  <p className="text-[#2DD4BF] text-[10px] font-black tracking-[0.2em] uppercase mb-0.5">{alumni.role}</p>
                  <p className="text-neutral-300 text-[10px] font-bold tracking-[0.1em] uppercase">{alumni.company}</p>
                </div>
                <h3 className="text-lg md:text-xl font-black tracking-normal mb-4 text-white flex-grow">{alumni.name}</h3>

                <div className="mt-auto grid grid-rows-[1fr] lg:grid-rows-[0fr] lg:group-hover:grid-rows-[1fr] lg:group-focus-within:grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]">
                  <div className="overflow-hidden min-h-0">
                    <div className="flex items-center justify-between pt-3 border-t border-white/10 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 transition-opacity duration-200">
                      <span className="text-xs md:text-sm text-neutral-300 font-medium">
                        {alumni.year}
                      </span>
                      {alumni.linkedin && (
                        <a
                          href={alumni.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${alumni.name} on LinkedIn`}
                          className="inline-flex items-center justify-center w-9 h-9 bg-[#080808]/80 backdrop-blur-md border border-white/15 rounded-full text-neutral-300 hover:text-[#2DD4BF] hover:border-[#2DD4BF]/50 transition-colors"
                        >
                          <LinkedinIcon className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 text-center space-y-6"
        >
          <div className="w-20 h-20 rounded-full bg-[#1A1A1A] border border-white/10 flex items-center justify-center mb-2">
            <Search className="w-8 h-8 text-neutral-400" />
          </div>
          <h3 className="text-2xl md:text-3xl font-black text-white">
            No matching alumni found for &ldquo;{searchQuery}&rdquo;
          </h3>
          <p className="text-neutral-300 text-lg max-w-2xl leading-relaxed">
            Try resetting your search or submit their details in the form below so we can include them in the network.
          </p>
          <button
            type="button"
            onClick={handleClearSearch}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#080808] font-black uppercase tracking-widest text-xs hover:bg-[#2DD4BF] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Search
          </button>
        </motion.div>
      )}

      {visibleCount < filteredAlumni.length && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-16 flex justify-center"
        >
          <MagneticWrap>
            {(labelStyle) => (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="px-8 py-4 rounded-full border-2 border-white/15 text-white font-black uppercase tracking-widest text-xs hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/10 transition-all duration-200 active:scale-x-[1.02] active:scale-y-[0.97] backdrop-blur-sm cursor-pointer"
              >
                <motion.span style={labelStyle} className="inline-block">
                  Show More Alumni ({filteredAlumni.length - visibleCount} remaining)
                </motion.span>
              </button>
            )}
          </MagneticWrap>
        </motion.div>
      )}
    </section>
  );
}
