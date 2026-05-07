import { useState } from 'react';
import {
  Input,
  Button,
  Table,
  Tag,
  message,
  Spin,
  Row,
  Col,
  Form,
  Upload,
} from 'antd';
import type { UploadFile, RcFile } from 'antd/es/upload/interface';
import { InboxOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { runWorkflow, uploadFile, COZE_IDS } from '../api/coze';
import type { GradingResp } from '../types';

const { Dragger } = Upload;

export default function GradingPage() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<GradingResp['result'] | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const onSubmitImage = async (values: Record<string, string>) => {
    if (fileList.length === 0) {
      message.warning('请先上传至少一张作业图片');
      return;
    }
    setLoading(true);
    try {
      const first = fileList[0];
      const raw = (first.originFileObj || first) as RcFile;
      message.loading({ content: '正在上传图片...', key: 'grading', duration: 0 });
      const fileId = await uploadFile(raw);
      console.log('[Grading] uploaded fileId =', fileId);

      const imageParam = JSON.stringify({ file_id: fileId });

      message.loading({ content: 'AI 正在识别并批改...', key: 'grading', duration: 0 });
      const resp = await runWorkflow<GradingResp>(COZE_IDS.grading, {
        student_id: values.studentId,
        student_name: values.studentName,
        image: imageParam,
      });
      setData(resp.result);
      message.success({ content: '批改完成', key: 'grading' });
    } catch (e) {
      const msg = (e as Error).message;
      console.error('[Grading] 批改失败:', e);
      message.error({
        content: '批改失败：' + msg,
        key: 'grading',
        duration: 8,
      });
    } finally {
      setLoading(false);
    }
  };

  const verdictColor = (v: string) =>
    v === '完全正确' ? 'green' : v === '部分正确' ? 'gold' : 'red';

  const radarOption = data
    ? {
        title: { show: false },
        tooltip: {},
        radar: {
          indicator: Object.keys(data.weak_points).map((d) => ({
            name: d,
            max: 1,
          })),
          axisName: { color: '#6f675f' },
          splitLine: { lineStyle: { color: '#d8cfc2' } },
          axisLine: { lineStyle: { color: '#d8cfc2' } },
          splitArea: {
            areaStyle: {
              color: ['rgba(255, 253, 248, 0.82)', 'rgba(244, 239, 230, 0.82)'],
            },
          },
        },
        series: [
          {
            type: 'radar',
            data: [
              {
                value: Object.values(data.weak_points),
                name: data.student_name,
                areaStyle: { opacity: 0.28, color: '#8f5638' },
                lineStyle: { color: '#8f5638', width: 2 },
                itemStyle: { color: '#6f8178' },
              },
            ],
          },
        ],
      }
    : null;

  return (
    <div className="workspace-grid">
      <aside className="control-panel">
        <header className="panel-header">
          <h2>批改输入</h2>
          <p>上传学生作业照片，自动识别、批改并生成错题本。</p>
        </header>
        <div className="panel-body">
          <Form
            form={form}
            layout="vertical"
            onFinish={onSubmitImage}
            initialValues={{ studentId: 'S001', studentName: '张小明' }}
          >
            <Row gutter={12}>
              <Col span={10}>
                <Form.Item
                  label="学生 ID"
                  name="studentId"
                  rules={[{ required: true }]}
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col span={14}>
                <Form.Item
                  label="学生姓名"
                  name="studentName"
                  rules={[{ required: true }]}
                >
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="上传作业图片">
              <Dragger
                multiple={false}
                accept="image/*"
                fileList={fileList}
                listType="picture"
                beforeUpload={(file) => {
                  const isImage = file.type.startsWith('image/');
                  if (!isImage) {
                    message.error('仅支持图片格式');
                    return Upload.LIST_IGNORE;
                  }
                  const lt10M = file.size / 1024 / 1024 < 10;
                  if (!lt10M) {
                    message.error('图片大小不能超过 10MB');
                    return Upload.LIST_IGNORE;
                  }
                  setFileList([
                    {
                      uid: file.uid,
                      name: file.name,
                      status: 'done',
                      originFileObj: file,
                    } as UploadFile,
                  ]);
                  return false;
                }}
                onRemove={() => {
                  setFileList([]);
                  return true;
                }}
              >
                <p className="ant-upload-drag-icon">
                  <InboxOutlined className="upload-icon" />
                </p>
                <p className="ant-upload-text upload-text">点击或拖拽上传作业照片</p>
                <p className="ant-upload-hint upload-hint">
                  支持 JPG / PNG · 单张 &lt;10MB
                </p>
              </Dragger>
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              size="large"
            >
              批改
            </Button>

            <div className="helper-text">
              客观题秒批 · 主观题 AI 批改约需 30~90 秒
            </div>
          </Form>
        </div>
      </aside>

      <main>
        {loading && (
          <section className="status-panel">
            <Spin tip="AI 正在批改中..." size="large" />
          </section>
        )}
        {!loading && !data && (
          <section className="empty-panel">
            <div>
              <h2>等待上传作业</h2>
              <p>上传作业照片后，这里会生成批改详情、薄弱点分析和个人错题本。</p>
            </div>
          </section>
        )}
        {!loading && data && (
          <section className="output-panel">
            <header className="result-header">
              <div>
                <h2>{data.student_name}</h2>
                <p>
                  {data.student_id} · 共 {data.summary.total} 题
                </p>
              </div>
              <div className="result-meta">
                <Tag color="default">
                  正确率 {(data.summary.accuracy * 100).toFixed(1)}%
                </Tag>
              </div>
            </header>
            <div className="result-body">
              <div className="metric-strip">
                <div className="metric-item">
                  <span>总题数</span>
                  <strong>{data.summary.total}</strong>
                </div>
                <div className="metric-item success">
                  <span>完全正确</span>
                  <strong>{data.summary.correct}</strong>
                </div>
                <div className="metric-item warning">
                  <span>部分正确</span>
                  <strong>{data.summary.partial}</strong>
                </div>
                <div className="metric-item danger">
                  <span>错误</span>
                  <strong>{data.summary.wrong}</strong>
                </div>
                <div className="metric-item accent">
                  <span>正确率</span>
                  <strong>{(data.summary.accuracy * 100).toFixed(1)}%</strong>
                </div>
              </div>

              {radarOption && (
                <section className="chart-shell">
                  <div className="section-header">
                    <h3>知识领域薄弱点</h3>
                  </div>
                  <ReactECharts option={radarOption} style={{ height: 320 }} />
                </section>
              )}

              <section className="table-shell">
                <div className="section-header">
                  <h3>批改详情</h3>
                  <span className="muted-text">{data.details.length} 条记录</span>
                </div>
                <Table
                  size="small"
                  rowKey="question_id"
                  pagination={false}
                  dataSource={data.details}
                  columns={[
                    { title: 'ID', dataIndex: 'question_id', width: 60 },
                    { title: '题目', dataIndex: 'question', ellipsis: true },
                    { title: '学生答案', dataIndex: 'student_answer', width: 120 },
                    { title: '参考答案', dataIndex: 'reference_answer', width: 120 },
                    {
                      title: '判定',
                      dataIndex: 'verdict',
                      width: 90,
                      render: (v) => <Tag color={verdictColor(v)}>{v}</Tag>,
                    },
                    {
                      title: '得分',
                      dataIndex: 'score',
                      width: 60,
                      render: (s: number) => s.toFixed(2),
                    },
                    {
                      title: '点评',
                      dataIndex: 'comment',
                      ellipsis: true,
                    },
                  ]}
                />
              </section>

              <section className="result-section">
                <div className="section-header">
                  <h3>个人错题本</h3>
                  <span className="muted-text">{data.wrong_book.length} 题</span>
                </div>
                {data.wrong_book.length === 0 ? (
                  <div className="empty-panel" style={{ minHeight: 180, borderRadius: 0, border: 0 }}>
                    <div>
                      <h2>全对，没有错题</h2>
                    </div>
                  </div>
                ) : (
                  <div className="wrong-book">
                    {data.wrong_book.map((w) => (
                      <div key={w.question_id} className="wrong-card">
                        <div className="wrong-card-tags">
                          <Tag color="red">{w.question_id}</Tag>
                          {w.knowledge_tags?.map((t) => (
                            <Tag key={t} color="purple">
                              {t}
                            </Tag>
                          ))}
                        </div>
                        <div className="wrong-card-title">{w.question}</div>
                        <div className="wrong-card-row">
                          <span className="wrong-card-student">
                            学生：{w.student_answer}
                          </span>
                          <span className="wrong-card-correct">
                            正确：{w.correct_answer}
                          </span>
                        </div>
                        <div className="wrong-card-reason">
                          错因：{w.error_reason}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
