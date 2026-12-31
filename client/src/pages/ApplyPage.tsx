import { Link } from 'react-router-dom';
import { Backdrop, Footer, Header } from '../components/Chrome';
import { Wizard } from '../components/Wizard';

export function ApplyPage() {
  return (
    <>
      <Backdrop />
      <div className="shell shell-apply">
        <Header />
        <p className="contact-banner">
          이미 신청했는데 연락처를 적지 않았다면{' '}
          <Link to="/contact" data-testid="contact-link">
            연락처를 등록
          </Link>
          해 주세요.
        </p>
        <Wizard />
        <Footer />
      </div>
    </>
  );
}
