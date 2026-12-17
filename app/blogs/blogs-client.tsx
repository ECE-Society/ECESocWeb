"use client";

import { BlogCard } from "@/modules/blogs/components/blog-card";
import { BlogHero } from "@/modules/blogs/components/blog-hero";
import { BlogPost } from "@/modules/blogs/types";
import { motion } from "framer-motion";
import { TextDecode } from "@/modules/home/components/text-decode";

export function BlogsClient({ posts }: { posts: BlogPost[] }) {
  if (!posts || posts.length === 0) return null;
  
  const featuredPost = posts[0];
  const regularPosts = posts.slice(1);

  return (
    <main className="min-h-screen pt-32 pb-32 px-6 md:px-12 lg:px-16 max-w-[1800px] mx-auto selection:bg-tertiary/30 selection:text-tertiary bg-surface text-on-surface">
      {/* Featured Hero Section */}
      <BlogHero post={featuredPost} />

      {/* Grid Header */}
      <motion.div 
        className="mb-12 flex flex-col gap-4 border-l-2 border-tertiary pl-8"
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <span className="text-tertiary font-black tracking-[0.3em] uppercase text-xs">
          <TextDecode text="Archive" />
        </span>
        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Latest Investigations</h2>
      </motion.div>
      
      <section className="focus-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {regularPosts.map((post, index) => (
          <motion.div 
            key={post.id}
            className="h-full"
            initial={{ opacity: 0.2, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.35), ease: [0.16, 1, 0.3, 1] }}
          >
            <BlogCard post={post} priority={index < 4} />
          </motion.div>
        ))}
      </section>
    </main>
  );
}
