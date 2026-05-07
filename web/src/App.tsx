import { Tabs, ConfigProvider, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import HomeworkPage from './pages/HomeworkPage';
import GradingPage from './pages/GradingPage';
import CommentPage from './pages/CommentPage';
import './App.css';

const WORKSPACES = [
  {
    key: 'homework',
    title: '分层出题',
    children: <HomeworkPage />,
  },
  {
    key: 'grading',
    title: '智能批改',
    children: <GradingPage />,
  },
  {
    key: 'comment',
    title: '个性化评语',
    children: <CommentPage />,
  },
];

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#8f5638',
          colorInfo: '#6f8178',
          colorSuccess: '#65735f',
          colorWarning: '#b57b45',
          colorError: '#a84431',
          colorText: '#1f1b16',
          colorTextSecondary: '#6f675f',
          colorBgContainer: '#fffdf8',
          colorBgLayout: '#f4efe6',
          colorBorder: '#d8cfc2',
          borderRadius: 4,
          controlHeight: 38,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
        },
        algorithm: theme.defaultAlgorithm,
      }}
    >
      <div className="app-shell">
        <header className="app-header">
          <div className="app-header-inner">
            <div className="app-logo">
              <div className="app-logo-badge">AI</div>
              <div>
                <div className="app-title">智慧作业助手</div>
                <div className="app-subtitle">小学数学 · 教师工作台</div>
              </div>
            </div>
          </div>
        </header>

        <main className="app-content">
          <div className="app-content-inner">
            <Tabs
              defaultActiveKey="homework"
              size="large"
              className="app-tabs"
              items={WORKSPACES.map((item) => ({
                key: item.key,
                label: item.title,
                children: item.children,
              }))}
            />
          </div>
        </main>

        <footer className="app-footer">
          AI 作业助手 · 创AI 项目演示
        </footer>
      </div>
    </ConfigProvider>
  );
}
