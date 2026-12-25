import dynamic from "next/dynamic";
import { NextSeo } from "next-seo";
import AnchorHeading from "components/anchorHeading";
import TravelSectionsSkeleton from "components/travelSectionsSkeleton";
import posterLayouts from "lib/posterLayout";

// The map and poster pull in world atlases and every journey, so keep them
// out of the initial bundle and show a skeleton while they load
const TravelSections = dynamic(() => import("components/travelSections"), {
  ssr: false,
  loading: TravelSectionsSkeleton,
});

// The poster's map dots and label positions take about a second to work out, so
// do it once at build time instead of in every visitor's browser
export async function getStaticProps() {
  return { props: { posterLayout: posterLayouts() } };
}

export default function Home({ posterLayout }) {
  return (
    <>
      <NextSeo
        title="Travel Map – Rishi Mohan"
        description="I've created this page to visualize all the locations I've been so far."
        openGraph={{
          site_name: "Travel Map – Rishi Mohan",
          title: "Travel Map – Rishi Mohan",
          description:
            "I've created this page to visualize all the locations I've been so far.",
        }}
        twitter={{
          handle: "@thelifeofrishi",
          site: "@thelifeofrishi",
          cardType: "summary_large_image",
        }}
      />

      <div className="flex items-start justify-center w-full mb-10 overflow-hidden max-h-[60vh] md:max-h-[50vh]">
        {/* The skeleton sits behind the map, which covers it once Google loads */}
        <div className="relative w-full h-[600px] shrink-0">
          <div
            aria-hidden
            className="absolute inset-0 bg-gray-500/10 animate-pulse motion-reduce:animate-none [animation-iteration-count:6]"
          />
          <iframe
            title="Map of places I've been"
            src="https://www.google.com/maps/d/u/0/embed?mid=1_yNkyfqV1g9kKRz0el2r46viCfw7RBXj"
            width="100%"
            height="600"
            className="relative"
          ></iframe>
        </div>
      </div>

      <article className="w-full px-5 pb-10 overflow-y-auto max-w-[620px] mx-auto">
        <AnchorHeading
          id="wanderland"
          className="mb-6 text-2xl md:text-3xl font-bold"
        >
          The Wanderland!
        </AnchorHeading>
        <div className="post-content leading-[1.7]">
          <p className="">
            I didn't know I would love travelling so much until back in 2017
            December when I first decided to do a solo to Udaipur. It was my
            first time out alone and god I felt scared but excited at the same
            time. After that trip to Udaipur I realized how travelling can add
            to your life in terms of knowledge, meeting new people and
            perspective. You meet people, talk to them and share experiences,
            cultures, ideas which is a big thing.
          </p>
          <p>
            The other aspect of travelling that I love is capturing moments, and
            that helped me up my photography game a bit. You can head over to my{" "}
            <a href="https://instagram.com/thelifeofrishi">Instagram</a> or{" "}
            <a href="http://unsplash.com/@rishi">Unsplash</a> to check some of
            the photos I've taken while exploring beautiful destinations. Lakes,
            the mountains, greenery and the clouds in the sky, scenes that you
            don't get to see on a regular day is what I like to capture.
          </p>
          <p>
            I've created this page to visualize all the locations I've been so
            far.
          </p>
        </div>
      </article>

      <TravelSections posterLayout={posterLayout} />
    </>
  );
}
