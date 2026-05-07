import { useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Button,
  message,
  Spin,
  Tag,
} from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import { chatWithBot, COZE_IDS } from '../api/coze';
import type { CommentResp } from '../types';

const { TextArea } = Input;

const STYLE_META: Record<
  string,
  { color: string; className: string }
> = {
  温和型: { color: 'magenta', className: 'gentle' },
  鼓励型: { color: 'orange', className: 'encouraging' },
  针对性: { color: 'blue', className: 'targeted' },
};

export default function CommentPage() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CommentResp | null>(null);

  const onSubmit = async (values: Record<string, unknown>) => {
    setLoading(true);
    try {
      const prompt = `请为我生成评语：
- 学生姓名：${values.studentName}
- 正确率：${values.accuracy}
- 亮点：${values.brightSpots}
- 薄弱点：${values.weakPoints}
- 具体表现：${values.specificCases}`;
      const resp = await chatWithBot<CommentResp>(COZE_IDS.comment, prompt);
      setData(resp);
      message.success('评语已生成');
    } catch (e) {
      message.error('生成失败：' + (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace-grid">
      <aside className="control-panel">
        <header className="panel-header">
          <div>
            <h2>学生表现输入</h2>
            <p>把成绩、亮点和薄弱项转成更可读、更有分寸的反馈文本。</p>
          </div>
        </header>
        <div className="panel-body">
          <Form
            form={form}
            layout="vertical"
            onFinish={onSubmit}
            initialValues={{
              studentName: '张小明',
              accuracy: 0.6,
              brightSpots: '应用题列式思路清晰；书写工整',
              weakPoints: '两位数乘两位数进位计算；答语缺失',
              specificCases:
                "在'苹果每箱24元买15箱'一题中，列式正确但120+240算错为340，且未写答语",
            }}
          >
            <Form.Item
              label="学生姓名"
              name="studentName"
              rules={[{ required: true }]}
            >
              <Input />
            </Form.Item>

            <Form.Item
              label="本次正确率（0~1）"
              name="accuracy"
              rules={[{ required: true }]}
            >
              <InputNumber
                min={0}
                max={1}
                step={0.05}
                style={{ width: '100%' }}
              />
            </Form.Item>

            <Form.Item label="亮点（可多条，分号分隔）" name="brightSpots">
              <TextArea rows={2} placeholder="例如：应用题列式清晰；书写工整" />
            </Form.Item>

            <Form.Item label="薄弱点（可多条，分号分隔）" name="weakPoints">
              <TextArea rows={2} placeholder="例如：进位加法；答语缺失" />
            </Form.Item>

            <Form.Item label="具体答题表现（关键素材）" name="specificCases">
              <TextArea
                rows={4}
                placeholder="举一个具体题目的作答情况，AI 会据此生成个性化细节"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              size="large"
            >
              生成三种风格评语
            </Button>

            <div className="helper-text">
              一次生成温和型 / 鼓励型 / 针对性三种语气，按需选用
            </div>
          </Form>
        </div>
      </aside>

      <main>
        {loading && (
          <section className="status-panel">
            <Spin tip="AI 正在润色评语..." size="large" />
          </section>
        )}
        {!loading && !data && (
          <section className="empty-panel">
            <div>
              <h2>等待生成评语</h2>
              <p>填写左侧素材后，这里会产出三种风格的反馈文案和学习建议。</p>
            </div>
          </section>
        )}
        {!loading && data && (
          <section className="output-panel">
            <header className="result-header">
              <div>
                <h2>{data.student_name}</h2>
                <p>共生成 {data.comments?.length || 0} 条不同风格评语</p>
              </div>
              <div className="result-meta">
                {typeof data.accuracy === 'number' && (
                  <Tag color="default">正确率 {(data.accuracy * 100).toFixed(0)}%</Tag>
                )}
              </div>
            </header>
            <div className="result-body">
              <div className="comment-stack">
                {(data.comments || []).map((c, idx) => {
                  const meta = STYLE_META[c.style] || {
                    color: 'default',
                    className: '',
                  };
                  return (
                    <article
                      key={idx}
                      className={`comment-sheet ${meta.className}`}
                    >
                      <header className="comment-sheet-header">
                        <h3>{c.style}</h3>
                        <div className="result-meta">
                          <Tag color={meta.color}>{c.text.length} 字</Tag>
                          <Button
                            size="small"
                            type="text"
                            icon={<CopyOutlined />}
                            onClick={() => {
                              navigator.clipboard.writeText(c.text);
                              message.success('已复制到剪贴板');
                            }}
                          >
                            复制
                          </Button>
                        </div>
                      </header>
                      <div className="comment-text">{c.text}</div>
                    </article>
                  );
                })}
              </div>

              {data.suggestions && data.suggestions.length > 0 && (
                <section className="result-section">
                  <div className="section-header">
                    <h3>学习建议</h3>
                    <span className="muted-text">{data.suggestions.length} 条</span>
                  </div>
                  <ul className="suggestion-list">
                    {data.suggestions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
