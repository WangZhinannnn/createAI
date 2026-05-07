import { useMemo, useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Button,
  Tag,
  message,
  Spin,
  Select,
  Row,
  Col,
  Divider,
} from 'antd';
import { chatWithBot, COZE_IDS } from '../api/coze';
import type { HomeworkResp, QuestionItem } from '../types';
import {
  GRADE_OPTIONS,
  getTopicsByGrade,
  KNOWLEDGE_POINTS,
} from '../data/knowledgePoints';

const { TextArea } = Input;

export default function HomeworkPage() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<HomeworkResp | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<string>('三年级下');

  const topicOptions = useMemo(() => {
    const list = getTopicsByGrade(selectedGrade);
    return list.map((k) => ({
      label: `${k.topic} · ${k.domain} · 难度 ${k.difficulty}`,
      value: k.topic,
    }));
  }, [selectedGrade]);

  const weakPointOptions = useMemo(() => {
    const currentIdx = GRADE_OPTIONS.indexOf(selectedGrade);
    if (currentIdx <= 0) return [];
    const earlierGrades = new Set(GRADE_OPTIONS.slice(0, currentIdx));
    return KNOWLEDGE_POINTS.filter((k) => earlierGrades.has(k.grade)).map(
      (k) => ({
        label: `${k.grade} · ${k.topic}`,
        value: `${k.grade}·${k.topic}`,
      }),
    );
  }, [selectedGrade]);

  const onGradeChange = (grade: string) => {
    setSelectedGrade(grade);
    const first = getTopicsByGrade(grade)[0];
    form.setFieldsValue({
      topic: first?.topic,
      weakPoints: [],
    });
  };

  const onSubmit = async (values: Record<string, unknown>) => {
    setLoading(true);
    try {
      const weak = Array.isArray(values.weakPoints)
        ? (values.weakPoints as string[]).join('，')
        : (values.weakPoints as string) || '无';
      const prompt = `请为我生成一份作业：
- 学段：${values.grade}
- 本次知识点（新学内容）：${values.topic}
- 班级学情：${values.classLevel}
- 历史薄弱点（需要在提升题中融入复习）：${weak}
- 题量：基础${values.basic}题 / 提升${values.improve}题 / 拓展${values.expand}题`;

      const resp = await chatWithBot<HomeworkResp>(COZE_IDS.homework, prompt);
      setData(resp);
      message.success('分层作业已生成');
    } catch (e) {
      message.error('生成失败：' + (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const renderSection = (
    title: string,
    colorClass: string,
    description: string,
    items: QuestionItem[],
  ) => (
    <section className={`question-group ${colorClass}`}>
      <header className="group-header">
        <div>
          <h3>{title}</h3>
          <p className="muted-text">{description}</p>
        </div>
        <span className="muted-text">共 {items?.length || 0} 题</span>
      </header>
      <div className="question-list">
        {(items || []).map((q) => (
          <article key={q.id} className="question-card">
            <div className="question-index">{q.id}</div>
            <div>
              <div className="question-tags">
                <Tag color="default">{q.type}</Tag>
                <Tag color="orange">难度 {q.difficulty}</Tag>
                <Tag color="geekblue">{q.knowledge_point}</Tag>
              </div>
              <p className="question-title">{q.question}</p>
              <div className="question-detail">
                <span>
                  <b>答案</b>：{q.answer}
                </span>
                <span>
                  <b>解析</b>：{q.analysis}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );

  return (
    <div className="workspace-grid">
      <aside className="control-panel">
        <header className="panel-header">
          <h2>作业参数</h2>
          <p>按年级、知识点与薄弱点，生成基础、提升、拓展三层作业。</p>
        </header>
        <div className="panel-body">
          <Form
            form={form}
            layout="vertical"
            onFinish={onSubmit}
            initialValues={{
              grade: '三年级下',
              topic: '两位数乘两位数',
              classLevel: '中等偏上',
              weakPoints: ['三年级上·多位数乘一位数'],
              basic: 5,
              improve: 5,
              expand: 3,
            }}
          >
            <Form.Item label="学段" name="grade" rules={[{ required: true }]}>
              <Select
                options={GRADE_OPTIONS.map((g) => ({ label: g, value: g }))}
                onChange={onGradeChange}
              />
            </Form.Item>

            <Form.Item
              label={
                <span>
                  本次知识点
                  <span className="field-note">本节新学内容</span>
                </span>
              }
              name="topic"
              rules={[{ required: true }]}
            >
              <Select
                showSearch
                placeholder="请选择本次作业要讲的新知识"
                options={topicOptions}
                optionFilterProp="label"
              />
            </Form.Item>

            <Form.Item
              label="班级学情"
              name="classLevel"
              rules={[{ required: true }]}
            >
              <Select
                options={['偏弱', '中等', '中等偏上', '偏强'].map((g) => ({
                  label: g,
                  value: g,
                }))}
              />
            </Form.Item>

            <Form.Item
              label={
                <span>
                  历史薄弱点
                  <span className="field-note">已学但未掌握，会融入提升题</span>
                </span>
              }
              name="weakPoints"
              tooltip="选择当前年级之前已学过、但学生掌握不牢固的知识点，AI 会在提升题中有意复习这些内容"
            >
              <Select
                mode="multiple"
                allowClear
                showSearch
                placeholder={
                  weakPointOptions.length === 0
                    ? '一年级上暂无历史知识'
                    : '可多选，留空则只围绕本次知识点出题'
                }
                options={weakPointOptions}
                optionFilterProp="label"
                maxTagCount="responsive"
                disabled={weakPointOptions.length === 0}
              />
            </Form.Item>

            <Divider style={{ margin: '8px 0 16px' }} />

            <div className="section-label">分层题量</div>
            <Row gutter={8}>
              <Col span={8}>
                <Form.Item label="基础" name="basic" style={{ marginBottom: 12 }}>
                  <InputNumber min={1} max={10} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="提升" name="improve" style={{ marginBottom: 12 }}>
                  <InputNumber min={1} max={10} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="拓展" name="expand" style={{ marginBottom: 12 }}>
                  <InputNumber min={1} max={10} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item style={{ marginTop: 8, marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                block
                size="large"
              >
                生成分层作业
              </Button>
            </Form.Item>
            <div className="helper-text">
              首次生成约需 20~40 秒，请耐心等待
            </div>
          </Form>
        </div>
      </aside>

      <main>
        {loading && (
          <section className="status-panel">
            <Spin tip="AI 正在精心命题..." size="large" />
          </section>
        )}
        {!loading && !data && (
          <section className="empty-panel">
            <div>
              <h2>等待生成作业</h2>
              <p>左侧填写作业参数后，结果会在这里按题型层级展开。</p>
            </div>
          </section>
        )}
        {!loading && data && (
          <section className="output-panel">
            <header className="result-header">
              <div>
                <h2>{data.meta?.topic}</h2>
                <p>
                  {data.meta?.grade} · {data.meta?.subject}
                </p>
              </div>
              <div className="result-meta">
                <Tag color="default">{data.meta?.generated_at}</Tag>
              </div>
            </header>
            <div className="result-body">
              <div className="summary-strip">
                <div className="summary-item">
                  <span>基础题</span>
                  <strong>{data.basic?.length || 0} 题</strong>
                </div>
                <div className="summary-item">
                  <span>提升题</span>
                  <strong>{data.improve?.length || 0} 题</strong>
                </div>
                <div className="summary-item">
                  <span>拓展题</span>
                  <strong>{data.expand?.length || 0} 题</strong>
                </div>
                <div className="summary-item">
                  <span>知识点</span>
                  <strong>{data.meta?.topic}</strong>
                </div>
              </div>

              {renderSection('基础题', 'basic-group', '巩固概念与基础计算', data.basic)}
              {renderSection('提升题', 'improve-group', '迁移应用与薄弱点复习', data.improve)}
              {renderSection('拓展题', 'expand-group', '开放思考与综合挑战', data.expand)}

              <details className="json-preview">
                <summary>查看原始 JSON</summary>
                <TextArea value={JSON.stringify(data, null, 2)} rows={12} />
              </details>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
