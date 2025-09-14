import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  Input,
  Button,
  VStack,
  HStack,
  FormControl,
  FormLabel,
  Select,
  Text,
  SimpleGrid,
  Card,
  CardBody,
} from '@chakra-ui/react';

export default function SearchPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [applicant, setApplicant] = useState('');
  const [ipc, setIpc] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (keyword) params.append('q', keyword);
    if (applicant) params.append('applicant', applicant);
    if (ipc) params.append('ipc', ipc);
    if (yearFrom) params.append('yearFrom', yearFrom);
    if (yearTo) params.append('yearTo', yearTo);
    
    navigate(`/results?${params.toString()}`);
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i);

  return (
    <Container maxW="container.xl" py={8}>
      <VStack spacing={8} align="stretch">
        <Box textAlign="center">
          <Heading size="2xl" mb={2}>idea</Heading>
          <Text fontSize="lg" color="gray.600">
            JPO Patent Database Search
          </Text>
        </Box>

        <Card>
          <CardBody>
            <VStack spacing={6}>
              <FormControl>
                <FormLabel>キーワード検索</FormLabel>
                <Input
                  placeholder="例: 生分解性プラスチック, ナノ粒子, AI"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  size="lg"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </FormControl>

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} w="full">
                <FormControl>
                  <FormLabel>出願人</FormLabel>
                  <Input
                    placeholder="例: トヨタ, ソニー"
                    value={applicant}
                    onChange={(e) => setApplicant(e.target.value)}
                  />
                </FormControl>

                <FormControl>
                  <FormLabel>IPC分類</FormLabel>
                  <Input
                    placeholder="例: A61K, H01L"
                    value={ipc}
                    onChange={(e) => setIpc(e.target.value)}
                  />
                </FormControl>
              </SimpleGrid>

              <HStack spacing={4} w="full">
                <FormControl>
                  <FormLabel>出願年（開始）</FormLabel>
                  <Select
                    placeholder="選択"
                    value={yearFrom}
                    onChange={(e) => setYearFrom(e.target.value)}
                  >
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </Select>
                </FormControl>

                <FormControl>
                  <FormLabel>出願年（終了）</FormLabel>
                  <Select
                    placeholder="選択"
                    value={yearTo}
                    onChange={(e) => setYearTo(e.target.value)}
                  >
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </Select>
                </FormControl>
              </HStack>

              <Button
                colorScheme="blue"
                size="lg"
                w="full"
                onClick={handleSearch}
              >
                検索
              </Button>
            </VStack>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <VStack align="start" spacing={2}>
              <Heading size="sm">検索のヒント</Heading>
              <Text fontSize="sm" color="gray.600">
                • キーワードは部分一致で検索されます
              </Text>
              <Text fontSize="sm" color="gray.600">
                • IPC分類は前方一致で検索されます（A61K → A61K9/51等も含む）
              </Text>
              <Text fontSize="sm" color="gray.600">
                • 複数条件はAND検索となります
              </Text>
            </VStack>
          </CardBody>
        </Card>
      </VStack>
    </Container>
  );
}