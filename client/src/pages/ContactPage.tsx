import { useState, type FormEvent } from 'react';
import {
  DEPARTMENTS,
  ENROLLED_GRADES,
  EXTERNAL_GRADES,
  normalizeMobile,
} from '@shared/domain.js';
import { validateContactUpdate } from '@shared/validate.js';
import { submitContacts } from '../api';
import { Backdrop, Footer, Header } from '../components/Chrome';
import { ChoiceGrid, FieldError, TextField } from '../components/ui';
import type { ApplicantType, Department, ExternalGrade, Grade } from '../types';

const TYPE_OPTIONS: { value: ApplicantType; label: string; hint: string }[] = [
  { value: '재학생', label: '본교 재학생', hint: '고1 · 고2' },
  { value: '입학예정자', label: '입학예정자', hint: '27 신입생' },
  { value: '교외학생', label: '교외학생', hint: '다른 학교 학생' },
];

export function ContactPage() {
  const [name, setName] = useState('');
  const [applicantType, setApplicantType] = useState<ApplicantType | ''>('');
  const [grade, setGrade] = useState('');
  const [department, setDepartment] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  function resetIdentity(nextType: ApplicantType) {
    setApplicantType(nextType);
    setGrade(nextType === '입학예정자' ? '27 신입생' : '');
    setDepartment('');
    setSchoolName('');
    setErrors({});
    setFormError('');
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const payload = {
      name,
      applicantType,
      grade,
      department,
      schoolName,
      studentPhone,
      guardianPhone,
    };
    const checked = validateContactUpdate(payload);
    if (!checked.ok) {
      setErrors(checked.errors);
      setFormError('');
      return;
    }
    setBusy(true);
    setErrors({});
    setFormError('');
    const result = await submitContacts(checked.value);
    setBusy(false);
    if (!result.ok) {
      setErrors(result.errors);
      setFormError(result.error);
      return;
    }
    setDone(true);
  }

  return (
    <>
      <Backdrop />
      <div className="shell">
        <Header />
        {done ? (
          <section className="card" data-testid="contact-success">
            <h2>연락처를 저장했습니다</h2>
            <p className="lead">입력하신 학생·보호자 연락처가 신청 기록에 반영되었습니다.</p>
          </section>
        ) : (
          <form className="card" onSubmit={onSubmit} data-testid="contact-form">
            <h2>연락처 등록</h2>
            <p className="lead">
              이미 신청한 학생이 학생·보호자 연락처를 남기거나 고칠 수 있습니다. 신청할 때 적은 이름과 소속만
              확인하며, 다른 신청 내용은 보여 주지 않습니다.
            </p>
            <TextField
              label="이름"
              value={name}
              onChange={setName}
              placeholder="신청서에 적은 이름"
              maxLength={30}
              autoComplete="name"
              testId="contact-name"
              error={errors.name}
            />
            <ChoiceGrid
              label="구분"
              options={TYPE_OPTIONS}
              value={applicantType}
              columns={1}
              error={errors.applicantType}
              onChange={(value) => resetIdentity(value as ApplicantType)}
            />
            {applicantType === '재학생' && (
              <>
                <ChoiceGrid
                  label="학년"
                  options={ENROLLED_GRADES.map((item) => ({ value: item, label: item }))}
                  value={grade}
                  columns={2}
                  error={errors.grade}
                  onChange={setGrade}
                />
                <ChoiceGrid
                  label="학과"
                  hint="신청할 때 반에 따라 붙은 학과를 골라 주세요."
                  options={DEPARTMENTS.map((item) => ({ value: item, label: item }))}
                  value={department}
                  columns={2}
                  error={errors.department}
                  onChange={(value) => setDepartment(value as Department)}
                />
              </>
            )}
            {applicantType === '입학예정자' && (
              <ChoiceGrid
                label="희망 학과"
                options={DEPARTMENTS.map((item) => ({ value: item, label: item }))}
                value={department}
                columns={2}
                error={errors.department}
                onChange={(value) => setDepartment(value as Department)}
              />
            )}
            {applicantType === '교외학생' && (
              <>
                <TextField
                  label="소속 학교"
                  value={schoolName}
                  onChange={setSchoolName}
                  placeholder="신청서에 적은 학교 이름"
                  maxLength={40}
                  autoComplete="organization"
                  testId="contact-school"
                  error={errors.schoolName}
                />
                <ChoiceGrid
                  label="학년"
                  options={EXTERNAL_GRADES.map((item) => ({ value: item, label: item }))}
                  value={grade}
                  columns={3}
                  error={errors.grade}
                  onChange={(value) => setGrade(value as ExternalGrade | Grade)}
                />
              </>
            )}
            <TextField
              label="학생 연락처"
              hint="휴대폰 번호를 적어 주세요."
              value={studentPhone}
              onChange={setStudentPhone}
              onBlur={() => {
                const normalized = normalizeMobile(studentPhone);
                if (normalized) setStudentPhone(normalized);
              }}
              placeholder="010-1234-5678"
              maxLength={20}
              autoComplete="tel"
              inputMode="tel"
              type="tel"
              testId="contact-student-phone"
              error={errors.studentPhone}
            />
            <TextField
              label="보호자 연락처"
              hint="보호자 휴대폰 번호입니다. 학생 번호와 같아도 됩니다."
              value={guardianPhone}
              onChange={setGuardianPhone}
              onBlur={() => {
                const normalized = normalizeMobile(guardianPhone);
                if (normalized) setGuardianPhone(normalized);
              }}
              placeholder="010-1234-5678"
              maxLength={20}
              autoComplete="tel"
              inputMode="tel"
              type="tel"
              testId="contact-guardian-phone"
              error={errors.guardianPhone}
            />
            {formError && (
              <p className="banner" role="alert" data-testid="contact-error">
                {formError}
              </p>
            )}
            <FieldError>{errors.form}</FieldError>
            <button type="submit" className="btn primary" disabled={busy} data-testid="contact-submit">
              {busy ? '저장 중…' : '연락처 저장'}
            </button>
          </form>
        )}
        <Footer />
      </div>
    </>
  );
}
