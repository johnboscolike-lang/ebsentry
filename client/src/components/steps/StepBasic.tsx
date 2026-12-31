import { DEPARTMENTS, EXTERNAL_GRADES, departmentForClass, normalizeMobile } from '@shared/domain.js';
import type { ApplicantType, Department, ExternalGrade, FormState, Grade } from '../../types';
import { ChoiceGrid, FieldError, TextField, cx } from '../ui';

const TYPE_OPTIONS: { value: ApplicantType; label: string; hint: string }[] = [
  { value: '재학생', label: '본교 재학생', hint: '고1 · 고2' },
  { value: '입학예정자', label: '입학예정자', hint: '27 신입생' },
  { value: '교외학생', label: '교외학생', hint: '다른 학교 학생' },
];

const ENROLLED_GRADE_OPTIONS: { value: Grade; label: string; hint: string }[] = [
  { value: '고1', label: '고1', hint: '1–8반' },
  { value: '고2', label: '고2', hint: '1–8반' },
];

export function StepBasic({
  form,
  errors,
  patch,
}: {
  form: FormState;
  errors: Record<string, string>;
  patch: (partial: Partial<FormState>) => void;
}) {
  const enrolled = form.applicantType === '재학생';
  const incoming = form.applicantType === '입학예정자';
  const external = form.applicantType === '교외학생';
  return (
    <div className="step" data-testid="step-basic">
      <section className="card">
        <TextField
          label="이름"
          value={form.name}
          onChange={(name) => patch({ name })}
          placeholder="홍길동"
          maxLength={30}
          autoComplete="name"
          testId="student-name"
          error={errors.name}
        />
      </section>
      <section className="card">
        <ChoiceGrid
          label="구분"
          hint="본교 재학생, 입학예정자, 다른 학교 학생 모두 신청할 수 있습니다."
          options={TYPE_OPTIONS}
          value={form.applicantType}
          columns={1}
          error={errors.applicantType}
          onChange={(applicantType) => patch({ applicantType: applicantType as ApplicantType })}
        />
      </section>
      {enrolled && (
        <section className="card">
          <ChoiceGrid
            label="학년"
            hint="재학생은 학년을 고른 뒤 반을 선택합니다."
            options={ENROLLED_GRADE_OPTIONS}
            value={form.grade}
            columns={2}
            error={errors.grade}
            onChange={(grade) => patch({ grade: grade as Grade })}
          />
        </section>
      )}
      {incoming && (
        <section className="card">
          <ChoiceGrid
            label="희망 학과"
            hint="입학예정자는 희망 학과만 선택합니다."
            options={DEPARTMENTS.map((department) => ({
              value: department,
              label: department,
            }))}
            value={form.department}
            columns={2}
            error={errors.department}
            onChange={(department) => patch({ department: department as Department })}
          />
        </section>
      )}
      {external && (
        <>
          <section className="card">
            <TextField
              label="소속 학교"
              hint="현재 다니고 있는 학교 이름을 적어 주세요."
              value={form.schoolName}
              onChange={(schoolName) => patch({ schoolName })}
              placeholder="예: 김포제일고등학교"
              maxLength={40}
              autoComplete="organization"
              testId="school-name"
              error={errors.schoolName}
            />
          </section>
          <section className="card">
            <ChoiceGrid
              label="학년"
              hint="본교 반이나 학과는 선택하지 않아도 됩니다."
              options={EXTERNAL_GRADES.map((grade) => ({
                value: grade,
                label: grade,
              }))}
              value={form.grade}
              columns={3}
              error={errors.grade}
              onChange={(grade) => patch({ grade: grade as ExternalGrade })}
            />
          </section>
        </>
      )}
      {enrolled && (form.grade === '고1' || form.grade === '고2') && (
        <section className="card">
          <fieldset className="field">
            <legend>
              반 <i className="req">*</i>
            </legend>
            <p className="field-hint">1·2반 기계과, 3·4반 전기과, 5·6반 화공과, 7·8반 전자과.</p>
            <div className="choice-grid cols-2" role="radiogroup" aria-label="반">
              {Array.from({ length: 8 }, (_, index) => index + 1).map((classNumber) => {
                const department = departmentForClass(classNumber);
                const selected = form.classNumber === classNumber;
                return (
                  <button
                    key={classNumber}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`class-${classNumber}`}
                    className={cx('choice', selected && 'on')}
                    onClick={() => patch({ classNumber })}
                  >
                    <strong>{classNumber}반</strong>
                    <small>{department}</small>
                  </button>
                );
              })}
            </div>
            <FieldError>{errors.classNumber}</FieldError>
          </fieldset>
          {form.department && (
            <div className="auto-dept" role="status">
              <p>
                {form.grade} {form.classNumber}반은 <strong>{form.department}</strong>
              </p>
            </div>
          )}
        </section>
      )}
      <section className="card">
        <TextField
          label="학생 연락처"
          hint="상담 안내를 받을 학생 휴대폰 번호입니다."
          value={form.studentPhone}
          onChange={(studentPhone) => patch({ studentPhone })}
          onBlur={() => {
            const normalized = normalizeMobile(form.studentPhone);
            if (normalized) patch({ studentPhone: normalized });
          }}
          placeholder="010-1234-5678"
          maxLength={20}
          autoComplete="tel"
          inputMode="tel"
          type="tel"
          testId="student-phone"
          error={errors.studentPhone}
        />
        <TextField
          label="보호자 연락처"
          hint="보호자 휴대폰 번호입니다. 학생 번호와 같아도 됩니다."
          value={form.guardianPhone}
          onChange={(guardianPhone) => patch({ guardianPhone })}
          onBlur={() => {
            const normalized = normalizeMobile(form.guardianPhone);
            if (normalized) patch({ guardianPhone: normalized });
          }}
          placeholder="010-1234-5678"
          maxLength={20}
          autoComplete="tel"
          inputMode="tel"
          type="tel"
          testId="guardian-phone"
          error={errors.guardianPhone}
        />
      </section>
    </div>
  );
}
