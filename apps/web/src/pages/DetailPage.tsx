import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  CardBody,
  CardHeader,
  Badge,
  Spinner,
  Alert,
  AlertIcon,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Table,
  Tbody,
  Tr,
  Td,
  SimpleGrid,
} from '@chakra-ui/react';
import axios from 'axios';
import { format } from 'date-fns';

export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const fetchDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/applications/${id}`);
      setData(response.data);
    } catch (err) {
      setError('データの取得に失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    try {
      return format(new Date(dateStr), 'yyyy/MM/dd');
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <Container maxW="container.xl" py={8}>
        <VStack spacing={4}>
          <Spinner size="xl" />
          <Text>読み込み中...</Text>
        </VStack>
      </Container>
    );
  }

  if (error || !data) {
    return (
      <Container maxW="container.xl" py={8}>
        <Alert status="error">
          <AlertIcon />
          {error || 'データが見つかりません'}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxW="container.xl" py={8}>
      <VStack spacing={6} align="stretch">
        <Breadcrumb>
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate('/')}>ホーム</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate(-1)}>検索結果</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>{data.appNumber}</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>

        <Card>
          <CardHeader>
            <VStack align="stretch" spacing={3}>
              <HStack justify="space-between">
                <Heading size="md">{data.appNumber}</Heading>
                {data.status && <Badge colorScheme="blue">{data.status}</Badge>}
              </HStack>
              <Text fontSize="xl" fontWeight="medium">
                {data.titleJa || data.titleEn || '（タイトルなし）'}
              </Text>
              {data.titleEn && data.titleJa && (
                <Text color="gray.600">{data.titleEn}</Text>
              )}
            </VStack>
          </CardHeader>
          <CardBody>
            <Table variant="simple">
              <Tbody>
                <Tr>
                  <Td fontWeight="bold">出願日</Td>
                  <Td>{formatDate(data.filingDate)}</Td>
                </Tr>
                <Tr>
                  <Td fontWeight="bold">種別</Td>
                  <Td>{data.kind || '—'}</Td>
                </Tr>
                <Tr>
                  <Td fontWeight="bold">状態</Td>
                  <Td>{data.status || '—'}</Td>
                </Tr>
              </Tbody>
            </Table>
          </CardBody>
        </Card>

        <Tabs>
          <TabList>
            <Tab>書誌情報</Tab>
            <Tab>分類</Tab>
            <Tab>引用文献</Tab>
            <Tab>経過情報</Tab>
          </TabList>

          <TabPanels>
            <TabPanel>
              <VStack spacing={4} align="stretch">
                {data.parties && data.parties.length > 0 && (
                  <Card>
                    <CardHeader>
                      <Heading size="sm">関係者</Heading>
                    </CardHeader>
                    <CardBody>
                      <VStack align="stretch" spacing={2}>
                        {data.parties.map((p: any, idx: number) => (
                          <HStack key={idx} justify="space-between">
                            <Text>{p.party.name}</Text>
                            <Badge>{p.role}</Badge>
                          </HStack>
                        ))}
                      </VStack>
                    </CardBody>
                  </Card>
                )}

                {data.publications && data.publications.length > 0 && (
                  <Card>
                    <CardHeader>
                      <Heading size="sm">公開情報</Heading>
                    </CardHeader>
                    <CardBody>
                      <VStack align="stretch" spacing={2}>
                        {data.publications.map((pub: any) => (
                          <HStack key={pub.pubNumber} justify="space-between">
                            <Text>{pub.pubNumber}</Text>
                            <Text fontSize="sm" color="gray.600">
                              {formatDate(pub.pubDate)}
                            </Text>
                          </HStack>
                        ))}
                      </VStack>
                    </CardBody>
                  </Card>
                )}

                {data.abstractJa && (
                  <Card>
                    <CardHeader>
                      <Heading size="sm">要約</Heading>
                    </CardHeader>
                    <CardBody>
                      <Text whiteSpace="pre-wrap">{data.abstractJa}</Text>
                    </CardBody>
                  </Card>
                )}
              </VStack>
            </TabPanel>

            <TabPanel>
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                {data.ipcs && data.ipcs.length > 0 && (
                  <Card>
                    <CardHeader>
                      <Heading size="sm">IPC分類</Heading>
                    </CardHeader>
                    <CardBody>
                      <VStack align="stretch" spacing={1}>
                        {data.ipcs.map((item: any, idx: number) => (
                          <HStack key={idx} justify="space-between">
                            <Text>{item.ipc.code}</Text>
                            {item.isMain && <Badge size="sm">主</Badge>}
                          </HStack>
                        ))}
                      </VStack>
                    </CardBody>
                  </Card>
                )}

                {data.fis && data.fis.length > 0 && (
                  <Card>
                    <CardHeader>
                      <Heading size="sm">FI分類</Heading>
                    </CardHeader>
                    <CardBody>
                      <VStack align="stretch" spacing={1}>
                        {data.fis.map((item: any, idx: number) => (
                          <Text key={idx} fontSize="sm">
                            {item.fi.themeCode} - {item.fi.fiCode}
                          </Text>
                        ))}
                      </VStack>
                    </CardBody>
                  </Card>
                )}

                {data.fterms && data.fterms.length > 0 && (
                  <Card>
                    <CardHeader>
                      <Heading size="sm">Fターム</Heading>
                    </CardHeader>
                    <CardBody>
                      <VStack align="stretch" spacing={1}>
                        {data.fterms.map((item: any, idx: number) => (
                          <Text key={idx} fontSize="sm">
                            {item.fterm.themeCode}{item.fterm.facet}{item.fterm.term}
                          </Text>
                        ))}
                      </VStack>
                    </CardBody>
                  </Card>
                )}
              </SimpleGrid>
            </TabPanel>

            <TabPanel>
              {data.citations && data.citations.length > 0 ? (
                <VStack spacing={3} align="stretch">
                  {data.citations.map((citation: any) => (
                    <Card key={citation.id}>
                      <CardBody>
                        <HStack justify="space-between">
                          <VStack align="start" spacing={1}>
                            {citation.citedDocno && (
                              <Text fontWeight="bold">{citation.citedDocno}</Text>
                            )}
                            {citation.nplText && (
                              <Text fontSize="sm">{citation.nplText}</Text>
                            )}
                          </VStack>
                          <VStack align="end">
                            <Badge>{citation.citedType}</Badge>
                            {citation.category && (
                              <Badge colorScheme="orange">{citation.category}</Badge>
                            )}
                          </VStack>
                        </HStack>
                      </CardBody>
                    </Card>
                  ))}
                </VStack>
              ) : (
                <Text color="gray.600">引用文献はありません</Text>
              )}
            </TabPanel>

            <TabPanel>
              {data.legalEvents && data.legalEvents.length > 0 ? (
                <VStack spacing={3} align="stretch">
                  {data.legalEvents.map((event: any) => (
                    <Card key={event.id}>
                      <CardBody>
                        <HStack justify="space-between">
                          <VStack align="start" spacing={1}>
                            <Text fontWeight="bold">{event.eventCode || '—'}</Text>
                            {event.detailJson && (
                              <Text fontSize="sm">
                                {JSON.stringify(event.detailJson)}
                              </Text>
                            )}
                          </VStack>
                          <Text fontSize="sm" color="gray.600">
                            {formatDate(event.eventDate)}
                          </Text>
                        </HStack>
                      </CardBody>
                    </Card>
                  ))}
                </VStack>
              ) : (
                <Text color="gray.600">経過情報はありません</Text>
              )}
            </TabPanel>
          </TabPanels>
        </Tabs>
      </VStack>
    </Container>
  );
}