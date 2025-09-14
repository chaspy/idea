import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Button,
  Card,
  CardBody,
  Badge,
  Spinner,
  Alert,
  AlertIcon,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
} from '@chakra-ui/react';
import axios from 'axios';
import { format } from 'date-fns';

interface SearchResult {
  id: string;
  appNumber: string;
  filingDate: string;
  status: string;
  titleJa: string;
  titleEn: string;
  applicants: string[];
  mainIpc: string;
}

interface SearchResponse {
  items: SearchResult[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function ResultsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchResults();
  }, [searchParams, page]);

  const fetchResults = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(searchParams);
      params.set('page', page.toString());
      
      const response = await axios.get<SearchResponse>(`/api/search?${params.toString()}`);
      setData(response.data);
    } catch (err) {
      setError('検索エラーが発生しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'yyyy/MM/dd');
    } catch {
      return dateStr;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; color: string }> = {
      '01': { label: '査定', color: 'blue' },
      '02': { label: '取下', color: 'gray' },
      '03': { label: '放棄', color: 'gray' },
      '04': { label: '拒絶', color: 'red' },
      '05': { label: '登録', color: 'green' },
    };
    const statusInfo = statusMap[status] || { label: status, color: 'gray' };
    return <Badge colorScheme={statusInfo.color}>{statusInfo.label}</Badge>;
  };

  if (loading) {
    return (
      <Container maxW="container.xl" py={8}>
        <VStack spacing={4}>
          <Spinner size="xl" />
          <Text>検索中...</Text>
        </VStack>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxW="container.xl" py={8}>
        <Alert status="error">
          <AlertIcon />
          {error}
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
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>検索結果</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>

        <HStack justify="space-between">
          <Heading size="lg">検索結果</Heading>
          <Text color="gray.600">
            {data?.pagination.total || 0} 件中 {((page - 1) * 50) + 1}-{Math.min(page * 50, data?.pagination.total || 0)} 件
          </Text>
        </HStack>

        {data?.items.length === 0 ? (
          <Alert status="info">
            <AlertIcon />
            検索条件に一致する特許が見つかりませんでした
          </Alert>
        ) : (
          <VStack spacing={4} align="stretch">
            {data?.items.map((item) => (
              <Card
                key={item.id}
                cursor="pointer"
                _hover={{ shadow: 'lg' }}
                onClick={() => navigate(`/doc/${item.id}`)}
              >
                <CardBody>
                  <VStack align="stretch" spacing={2}>
                    <HStack justify="space-between">
                      <HStack spacing={4}>
                        <Text fontWeight="bold">{item.appNumber}</Text>
                        {item.mainIpc && (
                          <Badge colorScheme="purple">{item.mainIpc}</Badge>
                        )}
                        {item.status && getStatusBadge(item.status)}
                      </HStack>
                      <Text fontSize="sm" color="gray.600">
                        {item.filingDate && formatDate(item.filingDate)}
                      </Text>
                    </HStack>
                    
                    <Box>
                      <Text fontSize="lg" fontWeight="medium">
                        {item.titleJa || item.titleEn || '（タイトルなし）'}
                      </Text>
                      {item.titleJa && item.titleEn && (
                        <Text fontSize="sm" color="gray.600" mt={1}>
                          {item.titleEn}
                        </Text>
                      )}
                    </Box>

                    {item.applicants.length > 0 && (
                      <HStack spacing={2}>
                        <Text fontSize="sm" color="gray.600">出願人:</Text>
                        <Text fontSize="sm">{item.applicants.join(', ')}</Text>
                      </HStack>
                    )}
                  </VStack>
                </CardBody>
              </Card>
            ))}
          </VStack>
        )}

        {data && data.pagination.totalPages > 1 && (
          <HStack justify="center" spacing={2}>
            <Button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              isDisabled={page === 1}
            >
              前へ
            </Button>
            <Text>
              {page} / {data.pagination.totalPages}
            </Text>
            <Button
              onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))}
              isDisabled={page === data.pagination.totalPages}
            >
              次へ
            </Button>
          </HStack>
        )}
      </VStack>
    </Container>
  );
}