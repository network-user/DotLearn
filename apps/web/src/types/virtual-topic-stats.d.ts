declare module 'virtual:topic-stats' {
  const topicStats: Record<
    string,
    Partial<Record<import('@dotlearn/contracts').TopicLanguage, number>> | undefined
  >;
  export default topicStats;
}
