import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect, type ReactNode } from 'react';
import { Backdrop } from './components/Backdrop';
import { Layout } from './components/Layout';
import { categoryOf, itemOf } from './data';
import { T } from './i18n';
import { CategoryPage } from './pages/CategoryPage';
import { Checkout, Confirmation, Details, Payment } from './pages/Booking';
import { Home } from './pages/Home';
import { Bookings, Favorites, Offers, Profile, Support } from './pages/Personal';
import { Empty } from './components/ui';
import { useRoute } from './router';
import { useApp } from './state';

export function App() {
  const [page = 'home', arg = ''] = useRoute();
  const { tx } = useApp();
  const key = `${page}/${arg}`;

  // New page: back to the top and move focus to the content for keyboard and screen-reader users.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (page !== 'home') document.getElementById('content')?.focus({ preventScroll: true });
  }, [key, page]);

  const category = categoryOf(arg);
  const item = itemOf(arg);
  let view: ReactNode = <Empty>{tx(T.notFound)}</Empty>;
  if (page === 'home') view = <Home />;
  else if (page === 'category' && category) view = <CategoryPage key={category.id} cat={category} />;
  else if (page === 'item' && item) view = <Details item={item} />;
  else if (page === 'checkout') view = <Checkout />;
  else if (page === 'payment') view = <Payment />;
  else if (page === 'confirmation') view = <Confirmation reference={arg} />;
  else if (page === 'bookings') view = <Bookings />;
  else if (page === 'favorites') view = <Favorites />;
  else if (page === 'offers') view = <Offers />;
  else if (page === 'profile') view = <Profile />;
  else if (page === 'support') view = <Support />;

  return (
    <MotionConfig reducedMotion="user">
      <Backdrop route={page} />
      <Layout page={page}>
        <AnimatePresence mode="wait">
          <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            {view}
          </motion.div>
        </AnimatePresence>
      </Layout>
    </MotionConfig>
  );
}
